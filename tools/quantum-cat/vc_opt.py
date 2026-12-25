# Собирает один лёгкий конвертер: ConvTranspose обратно, fp32-граф, веса в int8 (по каналам), динамическая длина
import onnx,numpy as np,copy
from onnx import numpy_helper as nh,helper as h,TensorProto as TP
gen=onnx.load('ov/tone_generator_ane.onnx');I={i.name:nh.to_array(i) for i in gen.graph.initializer};N=list(gen.graph.node);prod={o:n for n in N for o in n.output}
out=[];inits={}
def f32(name):
    a=I[name];inits[name]=a.astype(np.float32) if a.dtype==np.float16 else a
drop=set()
ren={}
for n in N:
    if n.op_type in('Reshape','Pad') and '/zi_' in n.output[0]:continue
    if n.op_type=='Constant' and not any(n.output[0] in k.input for k in N):continue
    if n.op_type=='Cast':ren[n.output[0]]=n.input[0];continue
    if n.op_type=='Conv' and n.input[0].endswith('/zi_c'):
        c=prod[n.input[0]];p=prod[c.input[0]];a=prod[p.input[0]];s=int(I[c.input[1]][2]//I[a.input[1]][2]);w=I[n.input[1]].astype(np.float32);w=np.ascontiguousarray(w.transpose(1,0,2)[:,:,::-1]);k=w.shape[2];nm=n.input[1]+'_T';inits[nm]=w;f32(n.input[2])
        out.append(h.make_node('ConvTranspose',[a.input[0],nm,n.input[2]],list(n.output),kernel_shape=[k],strides=[s],pads=[(k-s)//2]*2,name=n.output[0]));print('ups',s,k);continue
    k=copy.deepcopy(n)
    if k.op_type=='Constant':
        for a in k.attribute:
            if a.name=='value' and a.t.data_type==TP.FLOAT16:v=nh.to_array(a.t).astype(np.float32);a.t.CopyFrom(nh.from_array(v))
    for i,x in enumerate(k.input):
        if x in I:f32(x)
    out.append(k)
for k in out:
    for i,x in enumerate(k.input):
        while x in ren:x=ren[x]
        k.input[i]=x
    for i,x in enumerate(k.output):
        pass
# выход мог идти через Cast
last=[n for n in N if 'audio' in n.output][0]
if last.op_type=='Cast':
    for k in out:
        for i,x in enumerate(k.output):
            if x==last.input[0]:k.output[i]='audio'
gg=h.make_graph(out,'gen',[h.make_tensor_value_info('/Mul_output_0',TP.FLOAT,['b',192,'t'])],[h.make_tensor_value_info('audio',TP.FLOAT,['b',1,'n'])],[nh.from_array(v,k) for k,v in inits.items()])
# цельный fp32-граф
head=onnx.load('ov/tone_converter_head.onnx');names={n.name for n in head.graph.node}
m=onnx.ModelProto();m.CopyFrom(head);del m.graph.output[:]
for n in gg.node:
    k=copy.deepcopy(n);k.name='g_'+(k.name or k.output[0]);m.graph.node.append(k)
have={i.name for i in m.graph.initializer};assert not have&set(inits),list(have&set(inits))[:4]
m.graph.initializer.extend(gg.initializer);m.graph.output.append(gg.output[0]);m.ir_version=8
# общие одинаковые Constant не трогаем; сохраняем fp32 для сверки
for n in m.graph.node:
    if '/enc_q/Constant_7_output_0' in n.output:n.attribute[0].t.CopyFrom(nh.from_array(np.array(.3,np.float32)))
onnx.save(m,'conv32.onnx')
def shrink(src,dst,mn=2000):
    m=onnx.load(src);pre=[];ni=[];tot=0
    for i in m.graph.initializer:
        a=nh.to_array(i)
        if a.dtype!=np.float32 or a.size<mn or a.ndim<2:ni.append(i);tot+=a.nbytes;continue
        ax=tuple(range(1,a.ndim)) ;s=np.maximum(np.abs(a).max(axis=ax,keepdims=True)/127,1e-12);q=np.clip(np.round(a/s),-127,127).astype(np.int8);tot+=q.nbytes+s.nbytes
        ni+=[nh.from_array(q,i.name+'_q'),nh.from_array(s.astype(np.float32),i.name+'_s')];pre+=[h.make_node('Cast',[i.name+'_q'],[i.name+'_c'],to=TP.FLOAT),h.make_node('Mul',[i.name+'_c',i.name+'_s'],[i.name])]
    nn=pre+list(m.graph.node);del m.graph.initializer[:];del m.graph.node[:];m.graph.initializer.extend(ni);m.graph.node.extend(nn);onnx.save(m,dst);print(dst,round(tot/1e6,1),'МБ')
gg2=onnx.ModelProto();gg2.CopyFrom(h.make_model(gg,opset_imports=[h.make_opsetid('',14)]));gg2.ir_version=8;onnx.save(gg2,'gen32.onnx');shrink('gen32.onnx','gen8.onnx')
hd=onnx.load('ov/tone_converter_head.onnx')
for n in hd.graph.node:
    if '/enc_q/Constant_7_output_0' in n.output:n.attribute[0].t.CopyFrom(nh.from_array(np.array(.3,np.float32)))
hd.ir_version=8;onnx.save(hd,'head32.onnx');shrink('head32.onnx','head8.onnx')
shrink('conv32.onnx','conv8.onnx');shrink('ov/tone_ref_encoder.onnx','ref8.onnx')

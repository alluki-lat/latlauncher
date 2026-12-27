# иконка клона для экрана в вольере
from lib import *; import robot
reset(48); b, g = robot.build(True); bpy.context.scene.render.film_transparent = True; robot.mod; shot('ic_clone', (0, 0, 1.02), 1.75, 26, 8, (256, 256), 48, 35, floor=False, sun=4, ss=1.1)

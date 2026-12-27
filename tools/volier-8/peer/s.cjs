const { PeerServer } = require('peer'); PeerServer({ host: '127.0.0.1', port: 9123, path: '/', key: 'peerjs' }, () => console.log('ok'));

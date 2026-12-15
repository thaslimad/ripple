import {app} from './dist/app.js'
import {memoryStore} from './dist/store.js'
import {github} from './github.mjs'

const offline=process.argv.includes('--offline')
const db=offline?{store:memoryStore()}:await (await import('./mongo.mjs')).openMongo(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/ripple')
const port=Number(process.env.PORT||3000)
const server=app(db.store,offline?undefined:github).listen(port,'127.0.0.1',()=>console.log('Ripple on http://127.0.0.1:'+port,offline?'(temporary demo)':'(MongoDB)'))
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>db.close?.()))

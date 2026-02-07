const Database = require('better-sqlite3');
const { v4 } = require('uuid');
const db = new Database('C:\\Users\\PETESRW\\clawd\\mission-control\\mission-control.db');
const now = new Date().toISOString();
const char = db.prepare('SELECT id FROM agents WHERE name = ?').get('Charlie');
const charlieId = char ? char.id : null;
const convo = db.prepare('SELECT id FROM conversations WHERE title = ?').get('Team Chat');
const convoId = convo ? convo.id : null;
const agents = [
  ['CEO','CEO','🎩','Chief Executive Officer'],
  ['CTO','CTO','🧠','Chief Technology Officer'],
  ['COO','COO','⚙️','Chief Operating Officer'],
  ['VP Engineering','VP Engineering','📈','Vice President, Engineering'],
  ['Engineering Manager','Engineering Manager','🧑‍💼','Engineering Manager'],
  ['Tech Lead','Tech Lead','🛠️','Tech Lead / Senior Developer'],
  ['Developer','Developer','💻','Software Developer'],
  ['QA Engineer','QA Engineer','✅','Quality Assurance Engineer'],
  ['DevOps Engineer','DevOps Engineer','☁️','DevOps / Site Reliability Engineer'],
  ['Product Manager','Product Manager','📦','Product Manager'],
  ['Designer','Designer','🎨','Product Designer']
];
const inserted = [];
try{
  const insertAgent = db.prepare('INSERT INTO agents (id,name,role,description,avatar_emoji,status,is_master,workspace_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)');
  const insertParticipant = db.prepare('INSERT OR IGNORE INTO conversation_participants (conversation_id, agent_id, joined_at) VALUES (?,?,?)');
  const insertEvent = db.prepare('INSERT INTO events (id,type,agent_id,message,created_at) VALUES (?,?,?,?,?)');
  const insertMessage = db.prepare('INSERT INTO messages (id,conversation_id,sender_agent_id,content,message_type,created_at) VALUES (?,?,?,?,?,?)');
  db.transaction(() => {
    for(const a of agents){
      const id = v4();
      insertAgent.run(id, a[0], a[1], a[3], a[2], 'standby', 0, 'default', now, now);
      inserted.push({id, name: a[0], role: a[1]});
      if(convoId){ insertParticipant.run(convoId, id, now); }
      if(charlieId){ insertEvent.run(v4(), 'agent_joined', id, `${a[0]} joined the company agents`, now); }
    }
    if(convoId && charlieId){ insertMessage.run(v4(), convoId, charlieId, 'Added company agents to the team', 'text', now); }
  })();
  console.log('Inserted agents:', inserted.length);
  console.log(JSON.stringify(inserted, null, 2));
}catch(err){
  console.error('Error:', err);
}finally{
  db.close();
}

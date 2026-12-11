export function RecordAvatar({name}:{name:string}){return <span className="record-avatar" aria-hidden="true">{name.trim().split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join('')||'?'}</span>;}

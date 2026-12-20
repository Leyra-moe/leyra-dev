import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const source=read('js/administration.mjs');
const start=source.indexOf('function consoleProfileActions(');
const end=source.indexOf('function openConsoleProfile(',start);

test('delete Leyra account is an Owner-only console action even before profile initialization',()=>{
 const actions=runInNewContext(source.slice(start,end)+'\nconsoleProfileActions',{
   link:()=>'',button:(operation,id)=>operation+':'+id+';',assignableRoles:['Member','Developer'],
   canManageAccount:(actor,target)=>target!=='Owner'&&(actor==='Owner'||target==='Member')
 });
 const owner=actions('users',{id:'fixture',role:'Member'},'Owner');
 assert.match(owner.limited,/delete-account:fixture/);
 assert.doesNotMatch(owner.permissions,/delete-account/);
 assert.doesNotMatch(actions('users',{id:'fixture',role:'Member'},'Developer').limited,/delete-account/);
 assert.doesNotMatch(actions('users',{id:'fixture',role:'Owner'},'Owner').limited,/delete-account/);
 assert.doesNotMatch(actions('roles',{id:'fixture',role:'Member'},'Owner').limited,/delete-account/);
});
test('self-service and tickets do not offer deletion of a public UID profile',()=>{
 assert.doesNotMatch(read('index.html'),/Also remove my verified public showcases/);
 assert.doesNotMatch(read('js/account-privacy.mjs'),/deletionForm\.elements\.remove|Remove public showcase/);
 assert.doesNotMatch(source,/name="removeShowcases"/);
 assert.match(source,/removeShowcases:false/);
 assert.match(source,/delete-uid-profile/);
 assert.match(source,/No Genshin UID linked/);
 assert.match(source,/No Leyra username set\./);
});

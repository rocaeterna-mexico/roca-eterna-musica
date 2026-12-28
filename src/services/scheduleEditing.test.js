import test from "node:test";
import assert from "node:assert/strict";
import { serviceSlot, occupiedService, scheduleCopy, draftPrefix, readDrafts, draftFields, draftVersion, serviceIssues } from "./scheduleEditing.js";
import { resolveScheduledSong } from "./scheduleSongSync.js";
import { songEntry } from "./orderProposal.js";

const song={id:"a", title:"Uno", internalNotes:"Siempre",mainKey:"D"};
const original={id:"abc", date:"2026-05-20", serviceType:"miercoles-oracion", time:"19:00", leader:"L",
  generalNotes:"Aviso", sermonFocus:"Tema", specialProgram:[{title:"Aviso"}],status:"closed",followUp:{done:true},
  songs:[{...songEntry(song),notes:"Esta vez",repeatReason:"Otro"}]};

test("El horario usa día y hora, incluso para servicios históricos sin hora",()=>{
  assert.equal(serviceSlot({...original,time:""}),serviceSlot(original));
  assert.equal(serviceSlot({...original,time:"9:00"}),serviceSlot({...original,time:"09:00:00"}));
  assert.equal(serviceSlot({...original,date:""}),"");
  assert.equal(occupiedService(original,[original]),null);
  const next={...original,id:"other"};
  assert.equal(occupiedService(next,[original]),original);
  assert.equal(occupiedService({...next,time:"17:00"},[original]),null);
  assert.equal(occupiedService({...next,date:"2026-05-27"},[original]),null);
  for(const change of [{deleted:true},{active:false},{status:"Cancelado"}]){
    assert.equal(occupiedService(next,[{...original,...change}]),null);
  }
});

test("Duplicar conserva el orden sin publicar ni arrastrar notas, seguimiento o motivos",()=>{
  const copy=scheduleCopy(original);
  assert.equal(copy.date,"");
  assert.equal(copy.id,undefined);
  assert.equal(copy.status,"confirmed");
  assert.equal(copy.followUp,undefined);
  assert.equal(copy.leader,original.leader);
  assert.equal(copy.sermonFocus,"");
  assert.equal(copy.generalNotes,"");
  assert.deepEqual(copy.specialProgram,[]);
  assert.deepEqual(copy.songs,[songEntry(song)]);
  assert.equal(original.songs[0].notes,"Esta vez");
});

test("Las notas permanentes y las de un servicio son independientes",()=>{
  const actual=resolveScheduledSong(original.songs[0],[song]);
  assert.equal(actual.notes,"Esta vez");
  assert.equal(actual.repertoireNotes,"Siempre");
  assert.equal(resolveScheduledSong(songEntry(song),[song]).notes,"");
  assert.equal(resolveScheduledSong(original.songs[0],[]).notes,"Esta vez");
});

test("Los borradores se separan por cuenta y toleran datos ilegibles",()=>{
  const rows=new Map();
  for(const [who,id] of [["a",1],["a",2],["a:b",3]]) rows.set(draftPrefix(who)+id,JSON.stringify({data:draftFields(original),changed:id}));
  rows.set(draftPrefix("a")+"mal","{");
  const store={length:rows.size,key:i=>Array.from(rows.keys())[i],getItem:key=>rows.get(key)};
  assert.deepEqual(readDrafts(store,"a").map(x=>x.changed),[2,1]);
  assert.equal(readDrafts(store,"a:b").length,1);
  assert.equal(draftFields(original).followUp,undefined);
  assert.notEqual(draftVersion(original),draftVersion({...original,updatedAt:"later"}));
  assert.notEqual(draftVersion(original),draftVersion({...original,songs:[]}));
});

test("La revisión breve solo muestra pendientes concretos",()=>{
  assert.deepEqual(serviceIssues({alerts:[{title:"Listo"}]}),[]);
  const issues=serviceIssues({alerts:[{title:"PDF faltante",message:"Uno"}],groups:[{title:"Rotación",items:["Dos"]}]});
  assert.deepEqual(issues.map(g=>g.items),[["Uno"],["Dos"]]);
});

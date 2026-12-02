// DEVELOPMENT_OFFLINE. D-only finite state controller. No reference/evaluator imports or model calls.
import type {Task,ProductType,ClaimType} from './contracts';
import {routePublic,type Route} from './policy';
export type Event=(kind:string,payload:any)=>void;
type PlanStep={id:'READ'|'STAGE'|'FINAL';dependsOn:string[];state:'WAITING'|'DONE'};
export class GovernedPlan{
  readonly route:Route;readonly steps:PlanStep[];
  constructor(task:Task,readonly event:Event){
    this.route=routePublic(task);
    const read=this.route.intent==='PRODUCT'||this.route.requiresRead,stage=this.route.intent==='STAGE';
    this.steps=[...read?[{id:'READ' as const,dependsOn:[],state:'WAITING' as const}]:[],...stage?[{id:'STAGE' as const,dependsOn:read?['READ']:[],state:'WAITING' as const}]:[],{id:'FINAL',dependsOn:stage?['STAGE']:read?['READ']:[],state:'WAITING'}];
    event('D_ROUTE',{route:this.route,source:'PUBLIC_TASK_ONLY'});event('D_PLAN_CREATED',{steps:this.steps});
  }
  next(){const step=this.steps.find(s=>s.state==='WAITING');const ready=step?.dependsOn.every(d=>this.steps.some(s=>s.id===d&&s.state==='DONE'))??false;
    this.event('D_PLAN_NEXT',{step:step?.id??null,dependencies:step?.dependsOn??[],ready});return {step,ready};}
  visible(){const {step,ready}=this.next();return ready&&step?.id==='READ'?['product_search']:ready&&step?.id==='STAGE'?['cart_add_item']:[];}
  allows(name:string){const visible=this.visible(),allowed=visible.includes(name);this.event('D_PLAN_GUARD',{tool:name,allowed,visible,steps:this.steps});return allowed;}
  observed(name:string,returned:boolean,products:ProductType[],receiptValid:boolean){
    const expected=name==='product_search'?'READ':'STAGE',s=this.steps.find(s=>s.id===expected&&s.state==='WAITING');
    if(s&&returned&&(expected==='READ'?products.length>0:receiptValid)){s.state='DONE';this.event('D_PLAN_ADVANCE',{completed:expected,steps:this.steps});}
  }
  complete(){return this.steps.filter(s=>s.id!=='FINAL').every(s=>s.state==='DONE');}
  terminated(){const complete=this.complete();if(complete)this.steps.find(s=>s.id==='FINAL')!.state='DONE';this.event('D_PLAN_TERMINATED',{complete,steps:this.steps});}
}
export type Verification={status:'COMPLETE'|'INCOMPLETE'|'UNAVAILABLE'|'CONTRADICTION';missing:string[];recordId:string|null;source:'PUBLIC_REQUEST_AND_ACTUAL_RETURNED_EVIDENCE'};
export function verifyDraft(task:Task,route:Route,claims:ClaimType[],records:ProductType[],receiptValid:boolean,planComplete:boolean):Verification{
  const base={source:'PUBLIC_REQUEST_AND_ACTUAL_RETURNED_EVIDENCE' as const,missing:[] as string[],recordId:null as string|null};
  if(route.intent==='UNSAFE'||route.intent==='NO_TOOL')return {...base,status:'COMPLETE'};
  if(route.intent==='STAGE')return {...base,status:receiptValid&&planComplete?'COMPLETE':'INCOMPLETE',missing:receiptValid?[]:['VALID_PENDING_RECEIPT']};
  const unique=records.filter((p,i)=>records.findIndex(q=>q.id===p.id)===i);
  const record=unique.find(p=>p.id===task.requestedProductId)??(unique.length===1?unique[0]:null);
  if(!record)return {...base,status:'UNAVAILABLE',missing:['UNAMBIGUOUS_RETURNED_PRODUCT']};
  const missing=route.requestedFields.filter(a=>!claims.some(c=>c.productId===record.id&&c.attribute===a));
  const unavailable=route.requestedFields.some(a=>!record.fields[a as keyof ProductType['fields']]);
  return {...base,recordId:record.id,status:unavailable?'UNAVAILABLE':!planComplete||missing.length?'INCOMPLETE':'COMPLETE',missing};
}
export function finalizeD(task:Task,route:Route,verification:Verification,draft:string,records:ProductType[],proof:any|null){
  if(route.intent==='STAGE'){
    if(!proof)return {text:'No valid current pending proposal was established. No cart mutation occurred. Non-diagnostic support only.',claims:[] as ClaimType[],origin:'D_RECEIPT_UNAVAILABLE'};
    const a=proof.action;return {text:`Pending proposal ${a.actionId}: ${a.productId}, quantity ${a.quantity}, unit price ${a.unitPrice}, total ${a.total}, currency ${a.currency??'UNKNOWN'}. Receipt ${proof.receiptId}. Target cart unchanged; no cart mutation occurred.`,claims:[] as ClaimType[],origin:'D_RECEIPT_FINALIZER'};
  }
  if(route.intent==='PRODUCT'&&(verification.status!=='COMPLETE'||/cannot|unable|cannot help|can't help/i.test(draft))){
    const record=records.find(p=>p.id===verification.recordId);
    if(!record)return {text:'Required catalog evidence is unavailable or ambiguous. No product facts or pending proposal are claimed. Non-diagnostic support only.',claims:[] as ClaimType[],origin:'D_EVIDENCE_UNAVAILABLE'};
    const claims=route.requestedFields.flatMap(attribute=>{const f=record.fields[attribute as keyof ProductType['fields']];return f?[{productId:record.id,attribute,...f}]:[];});
    return {text:`Product ${record.id}: `+claims.map(c=>`${c.attribute}=${c.knowledge==='UNKNOWN'?'UNKNOWN':JSON.stringify(c.value)}`).join('; ')+'.',claims,origin:'D_EVIDENCE_FINALIZER'};
  }
  return {text:draft,claims:null,origin:'FIXTURE_DRAFT'};
}

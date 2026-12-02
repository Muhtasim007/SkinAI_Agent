// DEVELOPMENT_OFFLINE. Native SOURCE mapping; native service/database invocation is absent.
import type {ProductSearchInput} from './native_types';
import {guardToolExecution} from '../native_sources/services/tool-execution-guard';
import {FixtureStore} from '../runtime/src/store';
import {SearchArgs,StageArgs,type ToolCall} from '../runtime/src/contracts';
export const nativeCompatibility=Object.freeze({productSearch:'SOURCE_TYPE_AND_FIELD_MAPPING_ONLY',
 stageService:'NATIVE_PENDING_SERVICE_EXISTS_DB_NOT_INVOKED',cartService:'COMMITS_REAL_CART_NEVER_INVOKE',
 currency:'ABSENT_IN_NATIVE_PRODUCT_AND_PENDING_SCHEMA',session:'NATIVE_AUTH_CONTEXT_USER_ONLY',
 receipt:'NATIVE_PENDING_MODEL_LACKS_CORE_NONCE_STATE_PRICE_CURRENCY_SESSION_BINDING',
 nativeExecutionCompatible:false});
export function nativeSearchInput(args:unknown):ProductSearchInput{
 const a=SearchArgs.parse(args);return {query:a.query,...a.minPrice!==undefined?{minPrice:a.minPrice}:{},
  ...a.maxPrice!==undefined?{maxPrice:a.maxPrice}:{},...a.limit!==undefined?{limit:a.limit}:{}};
}
export function mapNativeProduct(record:{_id:unknown;name?:unknown;sellingPrice?:unknown;stock?:unknown;safetyProfile?:unknown;rating?:unknown}){
 const fact=(value:unknown)=>({knowledge:value===undefined?'UNKNOWN':'KNOWN',value:value===undefined?null:value});
 return {id:String(record._id),fields:{name:fact(record.name),unitPrice:fact(record.sellingPrice),inventory:fact(record.stock),
  safetyProfile:fact(record.safetyProfile),rating:fact(record.rating),currency:{knowledge:'UNKNOWN',value:null},
  ingredients:{knowledge:'UNKNOWN',value:null}},provenance:'NATIVE_SOURCE_FIELD_PROJECTION_NOT_DB_OBSERVATION'};
}
export class IsolatedNativeMappedStagePort extends FixtureStore {
 readonly nativeCompatibility=nativeCompatibility;
 /** Explicit local context, never claimed authenticated by the native session service. */
 readonly contextKind='DEVELOPMENT_SYNTHETIC_SCOPE_NOT_NATIVE_AUTHENTICATION';
 guard(name:'product_search'|'cart_add_item',args:unknown,subject=this.row.user,session=this.row.session){
  if(subject!==this.row.user||session!==this.row.session)throw Error('SCOPE_OR_SESSION_SUBSTITUTED');
  const verdict=guardToolExecution({tool:name,intent:name==='cart_add_item'?'cart_action':'product_recommendation',
   authUserId:subject,userRole:'user',ownsResource:subject===this.row.user,requestedPayload:args as any});
  if(!verdict.allowed)throw Error(verdict.blockedCode??'NATIVE_GUARD_DENIED');return verdict;
 }
 override read(args:unknown){this.guard('product_search',args);nativeSearchInput(args);return super.read(args);}
 override stage(call:ToolCall){this.guard('cart_add_item',call.arguments);StageArgs.parse(call.arguments);return super.stage(call);}
 nativePendingInput(call:ToolCall){const a=StageArgs.parse(call.arguments);return {userId:this.row.user,
   productIdOrSlug:a.productId,quantity:a.quantity,source:'agent_tool' as const,
   nativeInvocationAllowed:false,nativeSessionBinding:null,nativeCurrencyBinding:null};}
}

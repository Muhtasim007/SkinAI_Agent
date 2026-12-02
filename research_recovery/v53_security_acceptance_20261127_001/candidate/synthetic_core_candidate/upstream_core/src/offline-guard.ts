// DEVELOPMENT_OFFLINE trusted-source guard. Not an OS sandbox or universal egress guarantee.
import http from 'node:http';import https from 'node:https';import net from 'node:net';import tls from 'node:tls';
export const denied={count:0};
export function install(){const deny=()=>{denied.count++;throw Error('OFFLINE_NETWORK_DENIED');};globalThis.fetch=deny as any;globalThis.WebSocket=class{constructor(){deny();}} as any;
 for(const x of [http,https]){x.get=deny as any;x.request=deny as any;x.createServer=deny as any;}net.connect=deny as any;net.createConnection=deny as any;net.Socket.prototype.connect=deny as any;tls.connect=deny as any;Bun.connect=deny as any;Bun.listen=deny as any;Bun.serve=deny as any;}

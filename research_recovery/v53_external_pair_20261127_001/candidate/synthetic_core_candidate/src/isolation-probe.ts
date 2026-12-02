// DEVELOPMENT_OFFLINE negative control: only a disposable nonsecret canary path.
import {readFileSync} from 'node:fs';
try{readFileSync(Bun.argv[2]);process.stdout.write('UNEXPECTED_READ\n');process.exitCode=2;}
catch{process.stdout.write('PRIVATE_FILE_READ_DENIED\n');}

// DEVELOPMENT_OFFLINE nonexecuting CLI. No input/config/flag can enable a run.
process.stdout.write('{"error":"CLI_NONEXECUTING_SCOPE_AND_SOURCE_ACCEPTANCE_OPEN","PILOT_READY":false,"providerRequests":0}\n');
process.exitCode=2;

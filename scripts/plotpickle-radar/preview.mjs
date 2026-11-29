import { readFile, writeFile } from "node:fs/promises";
import { runOssChannel } from "../../lib/verification/plotpickle-radar/oss-channel.mjs";
import { selectDailyFindings, renderDailyReport } from "./daily-report.mjs";

const contract=JSON.parse(await readFile(new URL("../../config/plotpickle-radar/research-contract.json",import.meta.url),"utf8"));
if(contract.schedule.productionEnabled || contract.channels.some(c=>c.enabledInProduction)) throw Error("Preview runner cannot execute with production enabled.");
const now=new Date();
const date=new Intl.DateTimeFormat("en-CA",{timeZone:contract.schedule.timezone,year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
const previous=process.env.RADAR_PREVIEW_HISTORY ? JSON.parse(await readFile(process.env.RADAR_PREVIEW_HISTORY,"utf8")) : [];
if(!Array.isArray(previous))throw Error("History must be an array of normalized prior findings.");
const oss=await runOssChannel({contract,token:process.env.GITHUB_TOKEN,now});
const channelStatus={oss:oss.status,oer:"disabled",literature:"disabled",research:"disabled"};
const selection=selectDailyFindings({candidates:oss.candidates,previous,contract});
const body=renderDailyReport({date,selection,channelStatus,contract});
await writeFile("plotpickle-radar-preview.md",body+"\n");
await writeFile("plotpickle-radar-preview.json",JSON.stringify({date,previewOnly:true,channelStatus,ossDiagnostics:oss.diagnostics??{reason:oss.reason},historySupplied:Boolean(process.env.RADAR_PREVIEW_HISTORY),selection},null,2)+"\n");
console.log("Preview generated; no issue, schedule, state, or production writes. OSS: "+oss.status);
if(oss.status==="unavailable")process.exitCode=1;

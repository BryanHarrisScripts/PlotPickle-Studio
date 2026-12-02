import { readFile,writeFile } from "node:fs/promises";
import {discoverDaily,assertPublishableReport} from "./daily-discovery.mjs";
import {loadLegacyHistory} from "./publication-history.mjs";
import {renderDailyReport} from "./daily-report.mjs";
import { createApi,loadPublishedState,publishDaily } from "./publisher.mjs";
const repository="BryanHarrisScripts/PlotPickle-Studio";
const contract=JSON.parse(await readFile(new URL("../../config/plotpickle-radar/research-contract.json",import.meta.url),"utf8"));
if(process.env.GITHUB_REPOSITORY!==repository||process.env.GITHUB_REF!=="refs/heads/main"||process.env.RADAR_PRODUCTION!=="true")throw Error("Production runner requires authorized main-branch workflow");
if(!contract.schedule.productionEnabled||!contract.channels.every(c=>c.enabledInProduction))throw Error("Production activation flags are off");
const token=process.env.GITHUB_TOKEN;
const api=createApi({repository,token});
const now=new Date();
const date=new Intl.DateTimeFormat("en-CA",{timeZone:contract.schedule.timezone,year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
const history=await loadPublishedState(api,date);
if(history.alreadyPublished){console.log("Radar date already published; no duplicate write.");process.exit(0);}
let legacyHistory;
try{legacyHistory=loadLegacyHistory(process.env.PLOTPICKLE_RADAR_LEGACY_HISTORY);}catch(error){
 await writeFile("plotpickle-radar-production.json",JSON.stringify({date,status:"blocked",reason:error.message},null,2)+"\n");
 await writeFile("plotpickle-radar-production.md","# PlotPickle Radar — "+date+"\n\n"+error.message+"\n");
 throw error;
}
const {selection,channelStatus,diagnostics,ossDiagnostics}=await discoverDaily({contract,token,now,date,previous:history.previous,observed:history.observed,legacyHistory});
const report=renderDailyReport({date,selection,channelStatus,contract,diagnostics});
await writeFile("plotpickle-radar-production.md",report+"\n");
await writeFile("plotpickle-radar-production.json",JSON.stringify({date,channelStatus,diagnostics,selection},null,2)+"\n");
console.log("RADAR PRODUCTION HEALTH "+JSON.stringify(channelStatus));
// First publication and normal operation require each source to have responded.
// Missing optional README/manifest evidence may be partial; no fabricated findings.
if(Object.values(channelStatus).some(s=>!["ok","partial"].includes(s)))throw Error("Source unavailable; production publication withheld");
if(!ossDiagnostics.complete)throw Error("OSS query coverage incomplete; production publication withheld");
assertPublishableReport(selection,contract);
const published=await publishDaily(api,{date,report,selection,legacyHistory});
console.log("RADAR PUBLICATION "+JSON.stringify(published));

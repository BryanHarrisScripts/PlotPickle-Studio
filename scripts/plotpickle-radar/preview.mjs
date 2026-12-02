import { readFile, writeFile } from "node:fs/promises";
import {ossPublicationKeys,wasPublishedOss} from "./publication-history.mjs";
import {discoverDaily} from "./daily-discovery.mjs";
import {renderDailyReport} from "./daily-report.mjs";
import {createApi,loadPublishedState} from "./publisher.mjs";

const contract=JSON.parse(await readFile(new URL("../../config/plotpickle-radar/research-contract.json",import.meta.url),"utf8"));
// Preview is read-only even when the checked-out contract is production enabled.
contract.schedule.productionEnabled=false;
for(const c of contract.channels)c.enabledInProduction=false;
const now=new Date();
const date=new Intl.DateTimeFormat("en-CA",{timeZone:contract.schedule.timezone,year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
const token=process.env.GITHUB_TOKEN;
const history=await loadPublishedState(createApi({repository:"BryanHarrisScripts/PlotPickle-Studio",token}),date);
const fixtureHistory=process.env.RADAR_PREVIEW_HISTORY?JSON.parse(await readFile(process.env.RADAR_PREVIEW_HISTORY,"utf8")):[];
if(!Array.isArray(fixtureHistory))throw Error("History must be an array of normalized prior findings.");
const previous=[...history.previous,...fixtureHistory];
const {selection,channelStatus,diagnostics,ossDiagnostics,externalDiagnostics}=await discoverDaily({contract,token,now,date,previous,observed:history.observed});
const publishedOss=ossPublicationKeys(history.previous);
const selectedOss=[...Object.values(selection.selected).flat(),...selection.technology].filter(c=>c.channel==="oss");
const repeatCount=selectedOss.filter(c=>wasPublishedOss(c,publishedOss)).length;
const body=renderDailyReport({date,selection,channelStatus,contract,diagnostics});
await writeFile("plotpickle-radar-preview.md",body+"\n");
await writeFile("plotpickle-radar-preview.json",JSON.stringify({date,previewOnly:true,discoveryAllocation:contract.discoveryAllocation,channelStatus,ossDiagnostics,externalDiagnostics,diagnostics,studioPublicationHistory:{loaded:true,findingCount:history.previous.length,repeatCount},selection},null,2)+"\n");
console.log("RADAR SELECTION "+JSON.stringify({count:selection.selectedCount,oss:selection.ossCount,supplemental:selection.supplementalCount,headings:{...Object.fromEntries(Object.entries(selection.selected).map(([p,v])=>[p,v.length])),technology:selection.technology.length}}));
console.log("RADAR EVALUATION "+JSON.stringify({count:selection.evaluationCount,headings:selection.evaluation.reduce((a,x)=>(a[x.heading]=(a[x.heading]||0)+1,a),{})}));
console.log("RADAR CHANNEL DIAGNOSTICS "+JSON.stringify({oss:ossDiagnostics,...externalDiagnostics}));
console.log("Preview generated; no issue, schedule, state, or production writes. Channels: "+JSON.stringify(channelStatus));
if(Object.values(channelStatus).every(s=>s==="unavailable"||s==="disabled"))process.exitCode=1;

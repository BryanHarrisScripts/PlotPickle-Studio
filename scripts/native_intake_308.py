"""Apply the native intake change to the pinned Studio service, never a stored project."""

from verify_release_sync import require


def once(source, before, after):
    require(source.count(before) == 1, 'unexpected Studio template: ' + before[:52])
    return source.replace(before, after)


def install_readonly_intake(source):
    # Keep the write handler strict. Validation without originals may only ever
    # produce a draft response. No catalog lookup, upload or approval.
    source = "import {previewUnboundSource} from './native/screenplay-source.mjs';\n" + source
    original = ' const ppf=JSON.parse(sourceText);'
    start = source.index('async function importProject(request,env,args,{validateOnly=false}={})')
    end = source.index(' const first=candidates[0]?.address;', start)
    region = source[start:end]
    region = once(region, '{validateOnly=false}={}', '{validateOnly=false,previewPin}={}')
    region = once(region, original, r""" if(validateOnly&&previewPin&&(old.project?.id!==previewPin.id||
    old.project?.ppfSha256!==previewPin.ppfSha256))throw new Error('Active Studio source changed before preview');
 const ppf=JSON.parse(validateOnly?sourceText.replace(/^\uFEFF/,''):sourceText);
 const preview=async()=>previewUnboundSource({
  ppf,files:args.files===undefined?[]:args.files,
  sourceHash:await hashBytes(new TextEncoder().encode(sourceText)),current:old,
  refresh:async()=>(await readState(request,env)).state
 });
 if(validateOnly&&(args.files===undefined||Array.isArray(args.files)&&!args.files.length||
    ppf?.assetRegistry===undefined))return preview();""")
    original = " if(referenceOnly&&!sourceRefs.length)throw new Error('No portable storyboard image mappings or approved references found');"
    region = once(region, original, " if(validateOnly&&referenceOnly&&!sourceRefs.length)return preview();\n" + original)
    source = source[:start] + region + source[end:]

    # The selected Library source is still hash checked, both current-source and
    # revision guards apply, and a supplied image batch still requires its pin.
    original = " if(!sourceBytes.length||await hashBytes(sourceBytes)!==args.importPpfSha256)throw new Error('Selected PPF SHA-256 changed');"
    source = once(source, original, original + """
 if(validateOnly&&args.imageBundleFile===undefined){
  const sourceText=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(sourceBytes);
  const previewPin={id:state.project?.id,ppfSha256:state.project?.ppfSha256};
  return importProject(request,env,{expectedRevision:state.revision,sourceText},{validateOnly:true,previewPin});
 }""")
    source = once(source, "required:['expectedRevision','currentPpfSha256','importPpfSha256','imageBundleFile']",
                  "required:['expectedRevision','currentPpfSha256','importPpfSha256',...(name==='studio_import_project_files'?['imageBundleFile']:[])]")
    source = once(source, "description:'Read an exact selected Library PPF and a source-pinned batch",
                  "description:(name==='studio_validate_project_files'?'Preview a selected PPF without artwork as draft only. An optional image batch must be source pinned. ':'')+'Read an exact selected Library PPF and a source-pinned batch")

    original = next(line for line in source.splitlines() if line.startswith(
        "STUDIO_TOOLS.push({...STUDIO_TOOLS.find(t=>t.name==='studio_import_project'),name:'studio_validate_project'"))
    source = once(source, original, """{
 const importer=STUDIO_TOOLS.find(t=>t.name==='studio_import_project');
 const schema=importer.inputSchema;
 STUDIO_TOOLS.push({...importer,name:'studio_validate_project',
  description:'Preview a screenplay PPF alone or validate it with original pictures. No upload, import or story change. Draft-only results grant no approval or permission to import. An unlinked picture remains unverified.',
  inputSchema:{...schema,required:['expectedRevision','sourceText'],properties:{...schema.properties,
    files:{...schema.properties.files,minItems:0}}},
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}});
}""")
    return source

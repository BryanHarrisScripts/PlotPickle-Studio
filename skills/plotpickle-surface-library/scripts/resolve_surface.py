#!/usr/bin/env python3
"""Public canonical PlotPickle surface skeleton resolver. No private data or network calls."""
import json,sys
from pathlib import Path
R=Path(__file__).resolve().parents[1]/'references/registry.v1.json'
def resolve(surface):
    data=json.loads(R.read_text(encoding='utf-8'))
    sid=data['aliases'].get(surface,surface.upper())
    if sid not in data['surfaces']:
        raise KeyError(f'Unknown surface: {surface}')
    s=data['surfaces'][sid]
    if sid == 'HOME':
        nav = json.loads((R.parent / 'home-navigation.v2.json').read_text(encoding='utf-8'))
        manifest = R.parents[3] / 'plugin.json'
        ledger = R.parents[2] / 'plotpickle-release-lock/references/release-index.v1.json'
        release = (json.loads(manifest.read_text(encoding='utf-8'))['version'] if manifest.is_file()
                   else json.loads(ledger.read_text(encoding='utf-8'))['currentVersion'])
        return {'surfaceId':sid,'libraryVersion':data['libraryVersion'],'pluginRelease':release,'route':s['route'],'approval':s['approval'],'authority':'PP-SKIN-V2-HOME-LOCK-2026-12-11-02','order':[card['id'] for card in nav['cards']],'cards':nav['cards'],'dataSources':['open_chat_home (native app)', 'open_studio_home (native alias)', 'studio_list_projects (optional authorized context)'],'template':'templates/HOME-v2.1.dil.md','readOnlyEntry':nav['readOnlyEntry'],'privateStoryDataBundled':False,'projectionScope':'current six-choice fallback; prefer authenticated native Home'}
    return {'surfaceId':sid,'libraryVersion':data['libraryVersion'],'pluginRelease':data['pluginRelease'],'route':s['route'],'approval':s['approval'],'authority':s['authority'],'order':s['children'],'dataSources':s['dataSources'],'template':s['template'],'readOnlyEntry':s['readOnlyEntry'],'privateStoryDataBundled':False,'projectionScope':'historical child-layout reference; current native routing takes precedence'}
if __name__=='__main__':
    try:print(json.dumps(resolve(sys.argv[1] if len(sys.argv)>1 else 'HOME'),indent=2))
    except KeyError as e:print(str(e),file=sys.stderr);sys.exit(2)

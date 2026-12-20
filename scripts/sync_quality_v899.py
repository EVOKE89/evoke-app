"""Wrap the repository's existing synchronization command; preserve its source adapters.
Run from the repository root in the existing serialized GitHub Actions job.
"""
import argparse
import json
import os
import subprocess
import tempfile
from pathlib import Path
from event_quality_v899 import read_snapshot, row_map, preserve_identity

ROOT=Path(__file__).resolve().parents[1]


def atomic_bytes(path, data):
    path=Path(path)
    fd, name=tempfile.mkstemp(prefix='.evoke-quality-', dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as f:
            f.write(data); f.flush(); os.fsync(f.fileno())
        os.replace(name,path)
    finally:
        if os.path.exists(name): os.unlink(name)


def run(root=ROOT, command=None, as_of=None):
    root=Path(root); path=root/'events.json'
    original=path.read_bytes(); before=read_snapshot(path); row_map(before)
    if command is None: command=['node','scripts/sync.mjs']
    try:
        # Preserve the existing command and settings, including source permissions.
        subprocess.run(command,cwd=root,check=True,timeout=650)
        after=read_snapshot(path)
        validated=preserve_identity(before,after,as_of)
        atomic_bytes(path,(json.dumps(validated,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
    except BaseException:
        atomic_bytes(path,original)
        raise
    report=validated['qualityReviewV899']
    summary=f"EVOKE V8.9.9 quality: {report['total']} retained listings; {report['locationChangeCount']} field corrections; {report['rejectedNewRowCount']} rejected new rows; {report['counts']}"
    print(summary,flush=True)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        try:
            with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf-8') as f:
                f.write('### EVOKE V8.9.9 event quality\n\n'+summary+'\n\nReview `qualityReviewV899` in events.json. No duplicate merges or event ID migrations performed by the quality layer.\n')
        except OSError:
            print('::warning::Could not write workflow summary; catalogue validation succeeded.', flush=True)
    return validated


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.parse_args()
    run()

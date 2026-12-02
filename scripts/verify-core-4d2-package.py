"""Check the frozen tar and, optionally, an officially retargeted unpacked dist."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import tarfile

SHA256 = 'f9ff1e29371bb1f7046f6d700d0d82192a6210c7d9ddbb97d099d40235863bb1'
MANIFEST = '.openai/hosting.json'


def check(condition, message):
    if not condition:
        raise ValueError(message)


def verify(archive, dist, project):
    check(hashlib.sha256(archive.read_bytes()).hexdigest() == SHA256, 'candidate digest mismatch')
    with tarfile.open(archive) as tar:
        files = {str(PurePosixPath(m.name)): tar.extractfile(m).read()
                 for m in tar.getmembers() if m.isfile()}
    check(len(files) == 325, 'candidate file count')
    manifest = json.loads(files[MANIFEST])
    old_id = manifest['project_id']
    index = hashlib.sha256()
    for path, data in sorted(files.items()):
        if path != MANIFEST:
            check(old_id.encode() not in data, f'operating project ID in {path}')
            index.update(path.encode() + b'\0' + hashlib.sha256(data).digest())
    print('324 file content index:', index.hexdigest())
    if dist is None:
        return
    check(bool(project) and project != old_id, 'expected independent destination project ID')
    entries = list(dist.rglob('*'))
    check(not dist.is_symlink() and not any(p.is_symlink() for p in entries), 'unexpected symlink')
    actual = {p.relative_to(dist).as_posix(): p for p in entries if p.is_file()}
    check(actual.keys() == files.keys(), 'destination file list differs')
    for path, data in files.items():
        if path == MANIFEST:
            expected = {**manifest, 'project_id': project}
            check(json.loads(actual[path].read_bytes()) == expected, 'destination manifest differs')
        else:
            check(actual[path].read_bytes() == data, f'destination bytes differ: {path}')
    print('Verified destination project field, all other manifest fields and 324 files.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('--dist', type=Path)
    parser.add_argument('--project-id', help='actual destination ID returned by Sites')
    args = parser.parse_args()
    if (args.dist is None) != (args.project_id is None):
        parser.error('--dist and --project-id must be used together')
    verify(args.archive, args.dist, args.project_id)

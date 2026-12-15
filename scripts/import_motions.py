import sys,zipfile,pathlib,json
out=pathlib.Path('public/motions')
out.mkdir(parents=True,exist_ok=True)
manifest=[]
with zipfile.ZipFile(sys.argv[1]) as z:
    for item in z.infolist():
        if item.filename.lower().endswith('.glb'):
            name=pathlib.PurePosixPath(item.filename).name
            (out/name).write_bytes(z.read(item))
            manifest.append(name)
            print(name)
assert manifest, 'No GLB assets found'
(out/'manifest.json').write_text(json.dumps(manifest))
(out/'LICENSE.txt').write_text('CC0 1.0. Universal Animation Library by Quaternius; exported by KinemIQ. https://github.com/Kinemiq/free-game-animations')

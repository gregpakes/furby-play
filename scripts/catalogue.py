"""Read symbol names from a local Furby Connect World 2.2.2 expansion, without running it."""
import re
import struct
import sys
from zipfile import ZipFile

with ZipFile(sys.argv[1]) as archive:
    metadata = archive.read('assets/bin/Data/Managed/Metadata/global-metadata.dat')
if metadata[:4] != b'\xaf\x1b\xb1\xfa':
    raise ValueError('Expected Unity IL2CPP metadata')
offset, size = struct.unpack_from('<II', metadata, 24)
strings = metadata[offset:offset+size].decode('utf-8', errors='replace').split('\0')
names = list(dict.fromkeys(strings))
client = names[names.index('BTLEActivateGroupInput'):]
for heading, group in [
    ('Write methods', [s[5:] for s in client if re.fullmatch('Write[A-Z][a-zA-Z]+', s)]),
    ('Packet names', [s[6:] for s in client if re.fullmatch('Packet[A-Z][a-zA-Z]+', s)]),
    ('First input group', names[names.index('Inputs_1')+1:names.index('Inputs_2')]),
    ('Second input group', names[names.index('Inputs_2')+1:names.index('AnimInputs')]),
    ('Action names', [s[6:] for s in names if s.startswith('Input_') and s[6:7].isupper()]),
]:
    print()
    print(f'## {heading} ({len(group)})\n')
    for i in range(0, len(group), 5):
        print('- ' + ', '.join(f'`{item}`' for item in group[i:i+5]))

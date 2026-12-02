"""Source-only verification; does not exercise TypeScript, APIs or MongoDB."""
from pathlib import Path
from zipfile import ZipFile
from collections import Counter
from openpyxl import load_workbook
root = Path(__file__).resolve().parents[1]
data = root / 'spreadsheets data'
def workbook(name):
    return load_workbook(next(data.rglob(name)), data_only=True, read_only=True)
h = list(workbook('TBL-Highlights-Import-v2-26Nov2026.xlsx')['Highlights'].values)[1:]
assert len(h) == 27 and Counter(r[6] for r in h) == {'YES': 26, 'NO': 1}
print('Highlights: 27 source rows, 26 signed, 1 unsigned (Read Me describes two NO rows; actual flags govern).')
u = workbook('UnionCoop-October-2026-Verified-Import.xlsx')
rows = list(u['Channel Monthly'].values)[1:]
assert len({r[0] for r in rows} - {'All'}) == 5
assert next(r for r in rows if r[:2] == ('Instagram','Reach'))[2:4] == (241487,158072)
paid = list(u['Paid October'].values)[1:]
assert sum(r[1] for r in paid if r[0] != 'Total') == 89204 == paid[-1][1]
assert len([r for r in list(u['Top Content'].values)[1:] if isinstance(r[0],int)]) == 3
print('UC October: five platforms, 27 channel/aggregate rows, 3 Top Content rows, four paid lines AED 89,204; reach 158,072 -> 241,487.')
c = workbook('Competition-Capture-UnionCoop-Carrefour-LuLu-18-Nov-2026.xlsx')
assert c['Carrefour Register'].max_row - 1 == 57 and c['LuLu Register'].max_row - 1 == 54
assert workbook('EDIT-Google-Capture1-18Nov2026.xlsx')['Google Register (sample)'].max_row - 1 == 30
edit = workbook('EDIT-AdLibrary-Capture2-03Nov2026.xlsx')['Ad Register']
assert len([r for r in list(edit.values)[1:] if str(r[0]).isdigit()]) == 68
print('Competition register source rows: Carrefour 57, LuLu 54, EDIT Google 30, EDIT Meta November 68.')
for comp,date,count in [('carrefour-uae','2026-11-18',10),('lulu-hypermarket','2026-11-18',10),('edit-by-ahmed-seddiqi','2026-11-03',15)]:
    paths=list((root/'server/data/competition-assets'/comp/date).glob('*'))
    assert len([p for p in paths if p.is_file() and p.stat().st_size>0]) == count
    print(f'{comp} {date}: {count} nonempty packaged gallery files.')
s = list(workbook('Souqs-Top3-Import-Template.xlsx')['Top3'].values)[1:]
assert len(s)==6 and not any(r[-1]=='YES' for r in s)
print('Souqs: 6 template rows, zero signed rows.')

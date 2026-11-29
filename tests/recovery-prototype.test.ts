import {describe,expect,it} from 'vitest';
import {allSheets,allTables} from '../src/model';
import {validateBook} from '../src/storage';
import {backupFilename,createRecoveryDemo,historicalCopy,makeCopy,scopeCounts,validateDemoCopy} from '../src/recovery-prototype-fixtures';

describe('isolated recovery prototype',()=>{
  it('creates valid synthetic Fnt tabs with truthful contents counts',()=>{
    const book=createRecoveryDemo();validateBook(book);
    expect(allSheets(book).map(s=>s.name)).toEqual(['Ingredients','Meals','Master','Notebook','Units','Food groups']);
    expect(allTables(book).find(t=>t.name==='Ingredients')!.rows).toHaveLength(12);
    expect(scopeCounts(makeCopy(book))).toMatchObject({tabs:6,records:22,photos:6,supporting:2});
  });
  it('uses the exact requested local 24-hour filename shape',()=>{
    expect(backupFilename('Pixel Chrome',new Date(2026,10,28,14,13,40))).toBe('pixel-chrome_26-11-28_14-13-40.fnt.json');
  });
  it('keeps historical changes and asset gaps explicit without changing the device source',()=>{
    const book=createRecoveryDemo(),before=JSON.stringify(book),copy=historicalCopy(book);
    validateDemoCopy(copy);validateBook(copy.book);
    expect(copy.missingPhotos).toHaveLength(2);expect(scopeCounts(copy).photos).toBe(4);
    expect([...new Set([...copy.assets.map(asset=>asset.name),...copy.missingPhotos])].sort()).toEqual(makeCopy(book).assets.map(asset=>asset.name).sort());
    expect(JSON.stringify(book)).toBe(before);
  });
  it('rejects real archives and inconsistent synthetic completeness manifests',()=>{
    expect(()=>validateDemoCopy({format:'fnt-backup',version:1})).toThrow('Invalid synthetic backup');
    const copy=makeCopy(createRecoveryDemo());copy.requiredPhotos=99;
    expect(()=>validateDemoCopy(copy)).toThrow('manifest');
  });
});

import {describe,expect,it} from 'vitest';
import {allSheets,allTables,clone,key} from '../src/model';
import {reconcileRecoveryBooks} from '../src/recovery-prototype-sync';
import {validateBook} from '../src/storage';
import {backupFilename,createRecoveryDemo,historicalCopy,makeCopy,mergeRecoveryPackage,retainedComparisonSource,scopeCounts,validateDemoCopy} from '../src/recovery-prototype-fixtures';

describe('isolated recovery prototype',()=>{
  it('pins equal-book packages by their selected identity, not book equality',()=>{
    const left=makeCopy(createRecoveryDemo()),right={...clone(left),id:'other',path:'other-file.fnt.json',assets:[]};
    expect(retainedComparisonSource({left,right},'left',left.book).assets).toEqual(left.assets);
    expect(retainedComparisonSource({left,right},'right',right.book).assets).toEqual([]);
    expect(()=>retainedComparisonSource({left,right},undefined,left.book)).toThrow('pinned');
    const altered=clone(left.book);altered.title='Changed';expect(()=>retainedComparisonSource({left},'left',altered)).toThrow('pinned');
  });
  it('retains both package asset sets and makes different-byte collisions explicit',()=>{
    const left=makeCopy(createRecoveryDemo()),right=clone(left);
    right.assets=[{...right.assets[0],data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aE1kAAAAASUVORK5CYII='},{...right.assets[1],name:'right-only.png'},{name:'right.xlsx',kind:'excel',data:'UEsDBA=='},{name:'shared.xlsx',kind:'excel',data:'UEsDBA=='}];
    right.requiredPhotos=2;right.missingPhotos=[];
    left.assets.push({name:'left.xlsx',kind:'excel',data:'UEsDBA=='},{name:'shared.xlsx',kind:'excel',data:'UEsDBA=='});
    const unresolved=mergeRecoveryPackage(left,right,left.book);
    expect(unresolved.conflicts.map(item=>item.key)).toEqual(['photo:breakfast-demo.png']);
    expect(unresolved.copy.missingPhotos).toEqual(['breakfast-demo.png']);
    const resolved=mergeRecoveryPackage(left,right,left.book,{'photo:breakfast-demo.png':'right'});
    expect(resolved.copy.assets.find(asset=>asset.name==='breakfast-demo.png')!.data).toBe(right.assets[0].data);
    expect(scopeCounts(resolved.copy)).toMatchObject({photos:7,originals:3});
    expect(resolved.copy.assets.some(asset=>asset.name==='lentils-demo.png')).toBe(true);validateDemoCopy(resolved.copy);
  });
  it('automatically combines compatible saved edits using the actual sync merge',async()=>{
    const base=createRecoveryDemo(),local=clone(base),remote=clone(base),sheet=base.sheets[0];
    const first=key(sheet.rows[1].id,sheet.columns[2].id),second=key(sheet.rows[2].id,sheet.columns[2].id);
    local.sheets[0].cells[first].value=151;remote.sheets[0].cells[second].value=101;
    const result=await reconcileRecoveryBooks(base,local,remote);
    expect(result.conflicts).toEqual([]);expect(result.book!.sheets[0].cells[first].value).toBe(151);expect(result.book!.sheets[0].cells[second].value).toBe(101);
    expect(base.sheets[0].cells[first].value).toBe(150);
  });
  it('reserves manual comparison for incompatible concurrent changes',async()=>{
    const base=createRecoveryDemo(),local=clone(base),remote=clone(base),sheet=base.sheets[0],cell=key(sheet.rows[1].id,sheet.columns[2].id);
    local.sheets[0].cells[cell].value=151;remote.sheets[0].cells[cell].value=152;
    const result=await reconcileRecoveryBooks(base,local,remote);
    expect(result.conflicts.length).toBeGreaterThan(0);expect(result.book).toBeUndefined();
    remote.sheets[0].cells[cell].value=151;
    expect((await reconcileRecoveryBooks(base,local,remote)).conflicts).toEqual([]);
  });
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

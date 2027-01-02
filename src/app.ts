import {workbookToolbarHtml} from './workbook-toolbar';
import {meals as ingredientRelationshipContext} from './ingredient-relationships';
import {breakEditedIngredientLinks,refreshIngredientLinks,unlinkIngredientAmount,type IngredientAmountLink} from './ingredient-links';
import {refreshMealIngredients,selectedMealIngredient,unlinkMealIngredient,type MealIngredientLink} from './meal-ingredient';
import {openIngredientLinks,ingredientLinkButton,mountIngredientLinkHints} from './ingredient-links-ui';
import {openMealIngredient} from './meal-ingredient-ui';
import {mountStartupLoading} from './startup-loading';
import {mountHint,mountHyperlinkHints,safeHyperlink} from './hint-ui';
import {gridColumnLayout} from './grid-column-layout';
import {createCookingConfig,createFrozenMealsConfig,cookingContext,frozenMealsContext,cookingInputTarget,type CookingDisplayField} from './cooking';
import {applyReheatLinks,prepareReheatLinks,refreshReheatLinks,reheatMealCell} from './reheat-links';
import {assignCellInput,cellInputTarget,withSharedTextWrites,type Table} from './model';
import {mountCooking,type CookingBase} from './cooking-ui';
import {assertNutritionNameSaveSource,prepareNutritionNameSave} from './nutrition-name-save';
import {ingredientNotesLayoutMigration,isIngredientsSheet as ingredientSheet} from './food-capture';
import {recipePickerSource,restoreRecipePickerSelection,saveRecipePickerSelection} from './recipe-picker';
import {mapMealFields} from './meal-fields';
import './style.css';
import './scrollbars';
import {openPanelDatePicker} from './panel-date-ui';
import {mountWorkbookComparison} from './sync-comparison';
import {mergeComparison} from './comparison-merge';
import {combineDraftLogRefusals,draftLogConflict,draftLogRefusalMessage} from './draft-log-sync';
import type {ComparisonSource,ComparisonHost} from './comparison-host';
import {prepareSyncRecheck,type SyncRecheck} from './sync-recheck';
import {sameSharedWorkbook,syncEqual,withDevicePreferences} from './sync-merge';
import {comparisonDeviceName,uploadComparisonSnapshot,listComparisonSnapshots,readComparisonSnapshot,deleteComparisonSnapshot,listComparisonCommits,readComparisonCommit,snapshotDate,type ComparisonSnapshot,type ComparisonCommit} from './github-snapshots';
import {bindBackupDeviceName} from './backup-filename';
import {GitHubAuthenticationError,githubFormDefaults,sameGitHubDestination} from './github-client';
import {prepareCurrentFullBackup,replaceGitHubWorkbook,uploadFullBackup} from './github-backups';
import {backupIdentity} from './device-identity';
import {openFullBackupUpload,openGitHubBackupRestore,openNamedBackupDownload,prepareWithDeadline,workbookBackupContentsNotice,type FullBackupHost} from './github-backup-ui';
import { allSheets,allTables,addRow,addTableRows, addTableColumns, adjacentTableForCell, tableMembershipGaps, blankSheet, clone, columnIndex,createTranslationContext, createDemo, deleteColumn, deleteRows, duplicateSheet, expandAdjacentTable,expandPastedTableColumn, fillCells, getCell, groupMoveTarget, hypotheticalTagDescendants,inheritPastedTableGroups, insertColumn, insertSheetRows, isFault, key, letters, move, moveColumns, moveRows, moveIntoGroup, moveTargetGroups, outlineMembers, renameColumn, replaceTables, setInput, setHypotheticalTag, summaryMoveMembers, tableAt, translateCell, uid, uniqueName, type Cell, type Group, type ReferenceSource, type Sheet, type Workbook } from './model';
import { compile, displayFormula, Engine, scalar, type Ast } from './formula';
import { Store, MissingLocalDatabaseError, SyncConflict, SyncPaused, syncGitHub,mergeForSync,readPrivateWorkbook,readReplacementWorkbook,readPrivateWorkbookMetadata,readCanonicalWorkbook,createCanonicalWorkbook,workbookOnlyBackup, hasPendingContent,pendingContentCount,validateBook,validateBookMetadata,validateCellChanges, type Backup, type LocalState,type SyncResult,type SyncConfig,type PrivateWorkbookSource,type PackedPrivateWorkbookSource,type LocalRecoveryCopy } from './storage';
import {openPrivateWorkbook,type PrivateWorkbookAction} from './private-workbook-ui';
import {applyUndo,capturePatch,editSnapshot,patchDifference,structuralUndo,undoLimit,type History,type Patch,type UndoHistory,type UndoTextEditor} from './undo-history';
import {appendCommittedUndoHistory,captureCommittedTextHistory,enrollCommittedTextHistory,extendCommittedTextHistory,moveCommittedTextHistory,validateCommittedTextHistory,type CommittedTextCapture,type CommittedTextEntry,type CommittedUndoHistory} from './committed-text-history';
import {TextEditGroups,type TextEditChange,type TextEditState} from './text-edit-groups';
import {restoreTextSelection,textInputState,trackTextInput} from './text-input-history';
import {applyCellTextOperation,cellTextTargetSheet} from './cell-text-operation';
import {cellTextCheckpointDraftReason,prepareCellTextCheckpoint} from './cell-text-checkpoint';
import {currentTextHistoryPoint,type TextHistoryPoint,type TextHistoryTarget} from './anchored-text-history';
import {prepareDraftLogWithWorker,runSyncCodec} from './sync-processing';
import {cachedCellText,cellDisplayError,dateFormatContext,displayedDecimals,mountNutritionDisplay,numericCellText,nutritionCellDecimals,nutritionFieldText,nutritionMetadata,nutritionText,validDecimals} from './display-values';
import { bytes64,parseArchive,readArchive,stringifyArchive } from './archive';
import { enableButtonTextSelection,hasNativeTextSelection,nativeTextClipboardTarget,parseTsv,serializeTsv } from './clipboard';
import { cutCells, shiftCells } from './cell-operations';
import {duplicateRows} from './model';
import { displayExcelDate,excelDate,excelDateText,isDateFormat,parseDateInput } from './dates';
import { RowViewport } from './row-viewport';
import {captureSelection,headerSelectionTables,nearestHeaderTables,tableHeaderBounds,selectionCount,selectionRanges,selectionAxisIndices,mergeSelectionRanges,type SelectionArea,type SelectionBounds} from './selection';
import {reviewIngredientPromotion} from './ingredient-promotion-ui';
import {restaurantName,homeCookedRestaurant} from './food-capture';
import { defaultHeaderFormula,groupBlockToTop,positionalBlock } from './meal-block';
import { applyTableColumnFormula,columnCalculations,quantityDiagnostic,restoreCalculation,tableColumnFormulas } from './calculation';
import { groupReference,mountGroupPicker,newReference,referenceSettings,type ReferenceHost } from './reference-ui';
import { createCellDropdownTrigger,dropdownArrowHtml,dropdownManualActionHtml,dropdownOptionsKey,isClosedDropdownField,mountDropdownOptions,mountSelectDropdown,mountSourcePicker,sourcePickerControlsHtml,sourcePickerBodyHtml,findSheetHeaderHtml,positionTouchPanelDropdown,type SourcePage } from './dropdown-ui';
import { duplicateReference,moveReferenceGroup,referenceCaption,referenceChoices,referenceFormula,referenceGroups,referenceLabel,referenceNavigation,referenceUsages,removeReferenceValue,renameReferenceGroup,reorderReferenceSelection,setReferencePresentation,validationChoiceGroups,validationChoices,validationReference,type DropdownChoice,type ReferenceNavigation } from './references';
import { appendReferenceOption,conversionEditImpact,deleteReferenceColumns,referenceView,textPasteCellSheets,writeGridBinding,writeGridCell } from './reference-grid';
import {metadataKey,structureKey} from './mutation-keys';
import { hexToHsv,hsvToHex,normalizeHex } from './colors';
import { dropdownCatalog,dropdownFormatMigration,dropdownGroupMigration,seedDropdownCatalog,verifiedCatalogOrigins } from './dropdown-catalog';
import { canDetachFromGroup,constantSummaryRowLayout,detachFromGroups,groupContainsCell,hypotheticalProjection,hypotheticalMembers,joinPrecedingGroups,outlineGroups,outlineGutter,precedingGroupMember,tableGroupMembership,tableGroupProjection,ungroupPlainGroups } from './grouping';
import {getHypotheticalStyle,hypotheticalBadgeCss,hypotheticalCss,hypotheticalTextCss} from './hypothetical';
import {openHypotheticalSettings} from './hypothetical-ui';
import {navigationIcon,toolbarIcon} from './icons';
import {mountToolbar} from './toolbar';
import {mountTableSelection} from './table-selection-ui';
import {mountSelectionHandles} from './selection-ui';
import type {TableAxisEdit} from './table-operations';
import {planTableAxisEdit} from './table-edit-plan';
import {confirmTableExpansion} from './table-expansion-ui';
import {mountStickyTableHeaders} from './sticky-table-headers';
import {ensureTableSheetSpace,isMasterSheet,sheetGridExtent,sheetSpaceCounts,sheetTableTail,validateSheetSpace} from './sheet-space';
import {addMasterFood,anchorMasterDates,createMasterDay,defaultExerciseDaysAgo,editMasterDayInputs,inheritPastedMasterFoodDates,isMasterDayInput,isMasterDayMarker,localToday,masterLogging,nextLoggingDate,refreshMasterFoodDates,validateDayLogging} from './day-logging';
import {createMasterDayWithFoods,editNewDayFoods} from './new-day-foods';
import {createTable,recordTableEdits,recordTableVisit,renameTable,sortedTables} from './table-management';
import { mountGroupControls,outlineSwitchLine } from './grouping-ui';
import {createTextSearch} from './find';
import {loadPublishedTesting,publishedTestingId,untouchedStarter} from './published';
import {registerOfflineCache} from './offline-cache';
import {migrateDropdownData} from './dd-storage';
import {mountFieldKeyboards,numericKeyboardFields,prefersTouchInput,quantityKeyboardCell,touchNavigationButtonsHtml,unitKeyboardCell,virtualKeyboard as touchKeyboard} from './touch-keyboard';
import {addMealIngredient,applyMealRecipeCalculations,assertMealLogTextTarget,copyMealFood,createMealExerciseCellReader,createMealExerciseWrapReader,createMealNutritionReader,markMealNeedsNutrition,mealFields,mealLogConfig,mealLogContext,mealLogFieldContext,mealLogFieldText,mealLogTable,mealQuantityMutationColumns,moveMealFood,pasteMealFood,refreshMealIngredientCalculations,restoreMealFoodCalculations,useManualMealFood,writeMealLogText,type MealCalculationSnapshot,type MealField,type MealFoodCopy} from './meal-log';
import {mealLogFoodCardHtml,mountMealLog,type MealLogInputField,type MealLogTab,type MealLogTextChange,type MealLogView} from './meal-log-ui';
import {mountDraftPanel} from './draft-ui';
import {addDraftIngredient,appendNewFood,captureData,changedLinkedNutritionIntents,changedNutritionSnapshots,createFoodCaptureContext,draftLogReceipt,ensureIngredientFields,ensureNutritionFlow,ingredientKey,ingredientMapping,ingredientRecord,ingredientSource,newNutritionBatch,nutrients,nutritionFlow,nutritionFlowPath,numberValue,refreshNutritionPrompt,rememberIngredients,restoreNameVersion,saveNameVersion,scaledDraft,type DraftLogReceipt,type FoodValues,type IngredientIdentity,type NameVersion,type NutritionFlow,type NutritionTarget} from './food-capture';
import {assertMealDetailTarget,ensureMealDetailColumn,rawValue} from './meal-fields';
import {reviewDraftLogging} from './draft-logging';
import {DraftLogSavedButUnpublished,publishDraftLogGroup,type DraftLogOutcome} from './draft-log-publication';
import {mountIngredientsPanel,type IngredientsPanelHost} from './ingredients-ui';
import {addIngredientTableRow,moveIngredientTableRow,deleteIngredientTableRow} from './ingredient-table';
import {captureNutritionReview,nutritionReviewRows,queueNutritionReview,resolveNutritionReview,writeIngredientValues} from './ingredient-edit';
import {mountRestaurantField,showRestaurants} from './restaurant-ui';
import {mountNutritionPanel} from './nutrition-ui';
import {createNutritionTemplateHost} from './nutrition-template-provider';
import type {NutritionTemplateHost} from './nutrition-template-library';
import {createNutritionTemplateConnection,rejectNutritionTemplateAuthentication} from './nutrition-template-connection';
import {assertNutritionTemplateContext,captureNutritionTemplateContext,type NutritionTemplateContext} from './nutrition-template-context';
import {appendSelectedNutritionMeals,chooseNutritionTemplate,recordNutritionTemplateSelection,setNutritionPhotoAttachment} from './food-capture';
import {encodeNameBackup,parseNameBackup} from './nutrition-names';
import defaultNutritionPrompt from './nutrition-prompt.txt?raw';
import defaultPhotoAttachment from './nutrition-attach-photo-prompt.txt?raw';
import {hasConverterValues,importTableReview,newConverterState,validateConverterState,type ConverterReview,type ConverterState} from './nutrition-converter';
import type {ConverterMemorySave} from './nutrition-converter-ui';
import {beginLoggedNutritionCorrection,prepareNutritionRequest,requiresRestaurantContextUpgrade,nutritionResponseRequest,replaceNutritionRequest,sameNutritionRequest,stageNutritionRequestReview} from './nutrition-requests';
import {stageNutritionRecovery} from './nutrition-recovery';
import type {NutritionBatch} from './food-capture';
import {converterSignature,nutritionReceiptTargetSnapshot,prepareCertifiedNutritionApply,type PreparedNutritionApply} from './nutrition-apply';
import {prepareStandaloneImport,standaloneReview,standaloneSignature,type StandaloneReview} from './nutrition-converter-import';
import {nutritionMealDestinations} from './nutrition-meals';
import {inspectPhoto,missingPhotoRows,type PhotoBlob} from './food-photos';
import {renderTablePreview} from './table-preview';
import {makePhotoThumbnail} from './photo-images';
import {createPhotoUI,type PhotoScope} from './photo-ui';
import {createPrivatePhotoUI} from './private-photo-ui';

const root = document.querySelector<HTMLDivElement>('#app')!;
const existingDataOnly=import.meta.env.DEV&&import.meta.env.VITE_FNT_EXISTING_DATA_ONLY==='true';
const canonicalWorkbookPath='fnt-data.json';
const legacyPrivateSync=()=>!!state?.sync&&state.sync.path!==canonicalWorkbookPath;
let openingExistingData=existingDataOnly;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const grip=(horizontal:boolean)=>`<svg aria-hidden="true" width="${horizontal?12:8}" height="${horizontal?8:12}" viewBox="0 0 ${horizontal?12:8} ${horizontal?8:12}">${Array.from({length:6},(_,i)=>`<circle cx="${i%(horizontal?3:2)*4+2}" cy="${Math.floor(i/(horizontal?3:2))*4+2}" r="1" fill="currentColor"/>`).join('')}</svg>`;
const formattingShortcuts=[
  {key:'b',alt:false,action:'bold',label:'Bold'},
  {key:'i',alt:false,action:'italic',label:'Italic'},
  {key:'u',alt:false,action:'underline',label:'Underline'},
  {key:'5',alt:false,action:'strikethrough',label:'Strikethrough'},
  {key:'w',alt:true,action:'wrap',label:'Wrap text'},
  {key:'c',alt:true,action:'text-color',label:'Text color'},
  {key:'b',alt:true,action:'background-color',label:'Cell background color'},
  {key:'n',alt:true,action:'format',label:'Number format'}
];
let disposeShortcutHint:(()=>void)|undefined,hintButton:HTMLButtonElement|undefined,hintTimer:ReturnType<typeof setTimeout>|undefined;
function hideShortcutHint():void{
  clearTimeout(hintTimer);hintTimer=undefined;
  if(hintButton){
    const ids=(hintButton.getAttribute('aria-describedby')??'').split(' ').filter(id=>id&&id!=='shortcut-hint');
    if(ids.length)hintButton.setAttribute('aria-describedby',ids.join(' '));else hintButton.removeAttribute('aria-describedby');
  }
  disposeShortcutHint?.();disposeShortcutHint=undefined;hintButton=undefined;
}
function setShortcutHint(button:HTMLButtonElement|undefined|null,label:string,keys:string[],aria:string):void{
  if(!button)return;
  button.dataset.shortcutLabel=label;button.dataset.shortcutKeys=keys.join('|');button.setAttribute('aria-keyshortcuts',aria);button.removeAttribute('title');
}
function showShortcutHint(button:HTMLButtonElement,delay=0):void{
  hideShortcutHint();hintButton=button;
  const show=()=>{
    if(!button.isConnected||!button.dataset.shortcutKeys){hideShortcutHint();return;}
    const buttonRect=button.getBoundingClientRect();if(buttonRect.right<=0||buttonRect.left>=innerWidth||buttonRect.bottom<=0||buttonRect.top>=innerHeight){hideShortcutHint();return;}
    disposeShortcutHint=mountHint(button,button.dataset.shortcutLabel??button.textContent??'',button.dataset.shortcutKeys.split('|'));
  };
  if(delay)hintTimer=setTimeout(show,delay);else show();
}
document.addEventListener('pointerover',e=>{
  if(e.pointerType==='touch')return;
  const button=e.target instanceof Element?e.target.closest<HTMLButtonElement>('button[data-shortcut-keys]'):null;
  if(button&&!(e.relatedTarget instanceof Node&&button.contains(e.relatedTarget)))showShortcutHint(button,350);
});
document.addEventListener('pointerout',e=>{
  if(hintButton&&e.target instanceof Node&&hintButton.contains(e.target)&&!(e.relatedTarget instanceof Node&&hintButton.contains(e.relatedTarget))&&document.activeElement!==hintButton)hideShortcutHint();
});
document.addEventListener('focusin',e=>{const button=e.target instanceof HTMLButtonElement?e.target:null;if(button?.dataset.shortcutKeys)showShortcutHint(button,100);});
document.addEventListener('focusout',e=>{if(e.target===hintButton)hideShortcutHint();});
document.addEventListener('pointerdown',event=>{if(!(event.target instanceof Element&&event.target.closest('#shortcut-hint')))hideShortcutHint();},{capture:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideShortcutHint();},{capture:true});
document.addEventListener('scroll',()=>{const focused=document.activeElement;if(focused instanceof HTMLButtonElement&&focused.dataset.shortcutKeys)showShortcutHint(focused,100);else hideShortcutHint();},{capture:true});
window.addEventListener('resize',hideShortcutHint);
let book: Workbook, state: LocalState, store: Store, engine: Engine;
let sheetId = '', selected = {r:1,c:0}, anchor = {...selected}, page = 0, showHypothetical=true;
let selectionKind:'cells'|'rows'|'columns'='cells';
let extraSelections:SelectionArea[]=[];
let renderedSheet='',renderedTarget='',scrollTarget:number|{row:number;contextRows:number;align?:'bottom'|'nearest';afterRows?:number}|undefined,drawRowWindow:((force?:boolean,reuseRows?:boolean)=>void)|undefined;
let navigationRows:number[]=[],navigationColumns:number[]=[];
const measuredRowHeights=new Map<string,number>();
const pinnedRows=new Map<string,string[]>();
let selectionHandles:ReturnType<typeof mountSelectionHandles>|undefined,closeSelectionMenu:(()=>void)|undefined;
let exerciseCellReader:(row:string,column:string)=>boolean=()=>false;
let cellWrapReader:(row:string,column:string)=>boolean=()=>false;
let measureEditedRow:((editor:HTMLTextAreaElement)=>void)|undefined;
const pendingExerciseEditors=new Set<HTMLTextAreaElement>();
let exerciseEditorFrame=0;
let touchSelection=false,touchPointer:number|undefined;
let touchInputDevice=prefersTouchInput(navigator.maxTouchPoints,matchMedia('(pointer:coarse)').matches,matchMedia('(any-pointer:fine)').matches);
let inputPointerVersion=0;
document.body.classList.toggle('touch-input-device',touchInputDevice);
document.addEventListener('pointerdown',e=>{
  inputPointerVersion++;
  touchClickPointer=undefined;
  if(e.pointerType==='touch')touchInputDevice=true;
},{capture:true});
document.addEventListener('pointerup',e=>{
  const version=inputPointerVersion;
  // Finish the click before changing layouts underneath its target.
  setTimeout(()=>{
    if(version!==inputPointerVersion)return;
    if((e.pointerType==='mouse'||e.pointerType==='pen')&&!touchCell)touchInputDevice=false;
    if(document.body.classList.contains('touch-input-device')!==touchInputDevice){
      document.body.classList.toggle('touch-input-device',touchInputDevice);
      window.dispatchEvent(new Event('resize'));
    }
  },0);
},{capture:true});
let touchCell:{sheet:string;row:string;column:string}|undefined;
let touchTap:{pointer:number;x:number;y:number;r:number;c:number;menu:boolean}|undefined,touchTapHandled=-Infinity,touchClickPointer:number|undefined;
let clipboardInteraction=0;
for(const type of ['pointerdown','keydown','input','focusin'])document.addEventListener(type,()=>{clipboardInteraction++;},{capture:true,passive:true});
let touchOutsideGesture=false;
let fillSource:ReturnType<typeof bounds>|undefined,fillPointer:number|undefined;
let status = 'Opening local workbook...', error = '', busy = false, token = '';
const nutritionTemplateConnection=createNutritionTemplateConnection(()=>state?.sync&&token?{config:state.sync,token}:undefined);
let savedGeneration = 0, generation = 0, saving: Promise<void> = Promise.resolve();
let localStorageCheck:Promise<void>|undefined,localStorageFailure='';
let memoryRecoveryFlight:Promise<void>|undefined,memoryRecoveryAgain=false,memoryRecoveryActive=false;
let memoryRecoveryTimer:ReturnType<typeof setTimeout>|undefined;
let memoryRecoveryFailure='';
let primaryRecoveryFlight:Promise<void>|undefined,localStorageRecoveryWarning='';
const memoryRecoveryOperation={id:uid(),label:'Retained edits from unavailable local storage',time:new Date().toISOString()};
function preserveRetainedMemory():Promise<void>{
  if(!store||!state||!book||!engine||!sheetId)return Promise.resolve();
  if(primaryRecoveryFlight)return Promise.resolve();
  memoryRecoveryActive=true;memoryRecoveryAgain=true;
  if(memoryRecoveryFlight)return memoryRecoveryFlight;
  memoryRecoveryFlight=(async()=>{
    while(memoryRecoveryAgain){
      memoryRecoveryAgain=false;
      try{
        const captured=captureLocalBackup();
        if(!captured.recovery.localSaveConfirmed)captured.state.pending[captured.state.pending.length-1]=memoryRecoveryOperation;
        await store.preserveMemory({...captured,history:clone(currentUndoHistory())});
        memoryRecoveryFailure='';
      }catch(cause){memoryRecoveryFailure=cause instanceof Error?cause.message:String(cause);renderSaveStatus();break;}
    }
  })().finally(()=>{memoryRecoveryFlight=undefined;});
  return memoryRecoveryFlight;
}
async function ensurePrimaryCapture(source:NutritionBookSession):Promise<void>{
  assertNutritionSession(source);
  if(!store.connectionError)return;
  if(!(store.connectionError instanceof MissingLocalDatabaseError)){
    try{await store.checkAvailability();}
    catch(cause){if(!(cause instanceof MissingLocalDatabaseError)||cause!==store.connectionError)throw cause;}
  }
  if(!(store.connectionError instanceof MissingLocalDatabaseError))return;
  if(primaryRecoveryFlight){await primaryRecoveryFlight;assertNutritionSession(source);return;}
  clearTimeout(memoryRecoveryTimer);memoryRecoveryAgain=false;
  primaryRecoveryFlight=(async()=>{
    await memoryRecoveryFlight;await navigationSaving;assertNutritionSession(source);
    const owner=store,base=state,current=book,g=generation,revision=book.revision,epoch=undoHistoryEpoch,
      navigation=navigationSaving,draftText=draft,option=appendDraft,captured=captureLocalBackup();
    if(!captured.recovery.localSaveConfirmed)captured.state.pending[captured.state.pending.length-1]=memoryRecoveryOperation;
    const photos=captured.photos;
    const unchanged=()=>store===owner&&state===base&&book===current&&generation===g&&book.revision===revision&&
      undoHistoryEpoch===epoch&&navigationSaving===navigation&&draft===draftText&&appendDraft===option&&
      checkNutritionSession(source)&&!incomingPublicationFailed&&!comparisonActive&&!privateCopyOpen;
    status='Recovering current workbook into local storage...';renderSaveStatus();
    const result=await owner.restoreMissingDatabase({...captured,history:clone(currentUndoHistory())},unchanged);
    if(result.captured.book!==current.id||result.captured.version!==base.version||result.captured.revision!==revision)
      throw Error('The committed primary recovery receipt does not match the captured workbook. Keep this page open and review the preserved copies.');
    if(store!==owner||state!==base||!checkNutritionSession(source))
      throw Error('Primary recovery committed, but the workbook session changed. Current memory and the independently preserved copy were not replaced.');
    const exact=unchanged();
    state=result.state;
    const tables=new Set(allTables(book).map(table=>table.id));
    for(const [id,activity]of Object.entries(state.book.tableActivity??{})){
      if(!tables.has(id)||activity.visits===undefined)continue;
      const visits=Math.max(book.tableActivity?.[id]?.visits??0,activity.visits);
      if(book.tableActivity?.[id]?.visits!==visits)
        book.tableActivity={...book.tableActivity,[id]:{...book.tableActivity?.[id],visits}};
    }
    // A committed older capture is a primary base, never an acknowledgement of newer edits.
    if(exact){
      savedGeneration=g;scopedChanges=[];fullSaveRequired=false;compactionWrites=0;navigationError=undefined;
      for(const photo of photos)if(pendingPhotoBlobs.get(photo.id)===photo)pendingPhotoBlobs.delete(photo.id);
      memoryRecoveryActive=false;
    }else fullSaveRequired=true;
    localStorageFailure='';memoryRecoveryFailure='';
    localStorageRecoveryWarning=result.missingPhotos.length||result.missingOriginals.length?
      `${result.missingPhotos.length} historical photos and ${result.missingOriginals.length} original files remain unavailable; their references were retained`:'';
    status=exact?'Saved in this browser — current workbook recovered locally':'Unsaved newer edits - saving locally...';
    channel?.postMessage({version:state.version});renderSaveStatus();
  })().finally(()=>{primaryRecoveryFlight=undefined;});
  await primaryRecoveryFlight;
}
function scheduleMemoryRecovery():void{
  clearTimeout(memoryRecoveryTimer);
  memoryRecoveryTimer=setTimeout(()=>{memoryRecoveryTimer=undefined;if(store?.connectionError||memoryRecoveryActive)void preserveRetainedMemory();},350);
}
function reportLocalStorageFailure(cause:unknown,reopen=false):void{
  localStorageFailure=cause instanceof Error?cause.message:String(cause);
  if(reopen)error=localStorageFailure;
  renderSaveStatus();
}
function recheckLocalStorage():Promise<void>{
  if(!store||!state)return Promise.resolve();
  if(localStorageCheck)return localStorageCheck;
  localStorageCheck=store.checkAvailability().then(async()=>{
    if(savedGeneration!==generation||pendingPhotoBlobs.size)await flush();
    schedulePrivateSync(0);
  }).catch(reportLocalStorageFailure).finally(()=>{localStorageCheck=undefined;});
  return localStorageCheck;
}
function localStorageConnectionChanged(interrupted:boolean):void{
  if(!state||!book)return;
  if(store.connectionError){
    reportLocalStorageFailure(store.connectionError);
    clearTimeout(privateSyncTimer);privateSyncDue=0;
    void preserveRetainedMemory();
  }else{
    if(error===localStorageFailure)error='';
    localStorageFailure='';
  }
  renderSaveStatus();
  if(interrupted&&!localStorageCheck)void recheckLocalStorage();
}
let incomingPublicationFailed=false;
const undo: CommittedTextEntry[] = [], redo: CommittedTextEntry[] = [];
let undoNavigationVersion:number|undefined,undoHistoryEpoch=0;
let committedTextEditor:UndoTextEditor|undefined,committedTextEditorInput:HTMLInputElement|HTMLTextAreaElement|undefined;
function currentUndoHistory():CommittedUndoHistory {
  return{undo,redo,...(undoNavigationVersion!==undefined?{navigationVersion:undoNavigationVersion}:{}),...(committedTextEditor?{textEditor:committedTextEditor}:{})};
}
function applyUndoHistory(history:UndoHistory):void {
  validateCommittedTextHistory(history);
  undo.splice(0,undo.length,...history.undo);redo.splice(0,redo.length,...history.redo);
  undoNavigationVersion=history.navigationVersion;
  committedTextEditor=history.textEditor?clone(history.textEditor):undefined;committedTextEditorInput=undefined;
}
function installUndoHistory(history:UndoHistory={undo:[],redo:[]}):void {
  applyUndoHistory(history);undoHistoryEpoch++;
}
function pushNativeUndo(entry:History,textCommit?:TextCommit,refused?:string):CommittedTextEntry {
  let next:CommittedUndoHistory;
  if(textCommit){
    assertCellTextCommit(textCommit);
    const history={...textCommit.history,...(undoNavigationVersion!==undefined?{navigationVersion:undoNavigationVersion}:{})};
    const points=textCommit.capture.points.map(point=>({...point}));
    if(refused)points[points.length-1].draft=refused;
    next=textCommit.kind==='meal'&&textCommit.previous?
      extendCommittedTextHistory(book,history,textCommit.previous,points.slice(1),entry):
      enrollCommittedTextHistory(book,history,entry,textCommit.capture.target,points,textCommit.capture.options);
  }else next=appendCommittedUndoHistory(currentUndoHistory(),entry);
  const added=(textCommit?.capture.options.cursor===0?next.redo:next.undo).at(-1);
  if(!added)throw Error('The cell text checkpoints could not retain their committed position.');
  applyUndoHistory(next);return textCommit?.kind==='meal'?entry:added;
}
function undoNavigationChanged():void {
  generation++;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{void flush('Text history');},350);
}
function dismissCommittedTextEditor():void {
  committedTextEditorInput=undefined;
  if(committedTextEditor){committedTextEditor=undefined;undoNavigationChanged();}
}
function rememberCommittedTextEditor(target:TextHistoryTarget,point:TextEditState,position:Pick<UndoTextEditor,'stack'|'cursor'>,input:HTMLInputElement|HTMLTextAreaElement):void {
  committedTextEditor={target:clone(target),...position,start:point.start,end:point.end,direction:point.direction};
  committedTextEditorInput=input;
}
document.addEventListener('selectionchange',()=>{
  const saved=committedTextEditor,input=committedTextEditorInput;
  if(!saved||!input?.isConnected||document.activeElement!==input)return;
  const state=textInputState(input);
  if(saved.start===state.start&&saved.end===state.end&&saved.direction===state.direction)return;
  const text=(saved.stack==='undo'?undo:redo).at(-1)?.textHistory;
  if(!text||text.cursor!==saved.cursor||text.points[text.cursor]?.value!==input.value)return;
  committedTextEditor={...saved,start:state.start,end:state.end,direction:state.direction};undoNavigationChanged();
});
let copied: {sheet:string; r:number;c:number;rows:string[];columns:string[];cells:Cell[][];origins?:{row:string;column:string}[][];outlineOrigins?:{row:string;column:string}[][];cut?:boolean;table?:string;kind?:'rows'|'columns'|'cells'} | undefined;
const clipboardHistory=new WeakMap<History,{current:NonNullable<typeof copied>;restore:NonNullable<typeof copied>}>();
let saveTimer: ReturnType<typeof setTimeout>;
let scopedChanges:History[]=[],fullSaveRequired=false,compactionWrites=0;
const pendingPhotoBlobs=new Map<string,PhotoBlob>();
let compactionTimer:ReturnType<typeof setTimeout>|undefined;
let displayedVersion=0;
let movePaintFrame=0,resizePaintFrame=0,selectionPaintFrame=0,previewGeneration=-1;
let boundaryPreview:{axis:'row'|'column';boundary:number;index:number;after:boolean;generation:number;ids:string[]}|undefined;
let draft:string|undefined;
let draftLiteral=false;
interface CellTextEdit {
  target:string;
  groups:TextEditGroups;
  editor?:HTMLTextAreaElement;
  originMode?:{literal:boolean;draft?:string};
  modes:{before:boolean;after:boolean}[];
  redoModes:{before:boolean;after:boolean}[];
  committed?:{value:string;literal:boolean};
}
interface CellTextCommit {
  readonly kind:'cell';
  readonly capture:CommittedTextCapture;
  readonly edit:CellTextEdit;
  readonly history:CommittedUndoHistory;
  readonly generation:number;
  readonly epoch:number;
  readonly rawText:string;
  readonly literal:boolean;
  readonly restore:TextEditState;
  readonly selection:{selected:typeof selected;anchor:typeof anchor;scrollTarget:typeof scrollTarget};
}
interface MealTextCommit extends Omit<CellTextCommit,'kind'|'edit'> {
  readonly kind:'meal';
  readonly input:MealLogTextChange['input'];
  readonly previous?:CommittedTextEntry;
}
type TextCommit=CellTextCommit|MealTextCommit;
type MutationOperation=(()=>void)|{apply:()=>void;textCommit?:TextCommit;retainCatalogMigrations?:boolean};
let mealTextOwner:{input:MealLogTextChange['input'];entry:CommittedTextEntry;generation:number;epoch:number}|undefined;
let mealTextFailure:{input:MealLogTextChange['input'];acceptedText:string}|undefined;
let cellTextEdit:CellTextEdit|undefined;
const cellTextBindings=new Map<HTMLTextAreaElement,ReturnType<typeof trackTextInput>>();
let refreshCellDropdown:(()=>void)|undefined;
let movingColumns:string[]|undefined;
let movingRows:string[]|undefined,referenceId:string|undefined,selectionTable:string|undefined;
let closeMoveAutoScroll:(()=>void)|undefined;
let edgeMoveGroups:string[]|undefined;
let groupEdgeTargets:Map<Group['axis'],Map<number,Group[]>>|undefined;
let tableSelectionMode=false,tableSelectionTarget:string|undefined,selectionScope:string|undefined;
let lastVisitedTable:string|undefined;
let extendHeaderSelection=false;
let viewportSelectionTables=(tables:typeof book.tables,_axis:'row'|'column'):typeof book.tables=>tables;
let movePreview:{axis:'row'|'column';boundary:number;index:number;after:boolean;groupId?:string}|undefined;
let appendDraft:{source:string;column:string;value:string}|undefined;
let colorPicker:{pending:boolean;commit:()=>boolean;close:(apply?:boolean)=>boolean}|undefined;
let referenceNotice='';
let awaitingMutationConfirmation=false;
let hypotheticalOverridePreview:{sheet:string;axis:Group['axis'];ids:Set<string>;table?:string}|undefined;
let maskedCell:(row:string,column:string)=>boolean=()=>false;
let groupProjection:ReturnType<typeof tableGroupProjection>|undefined;
let hypotheticalOverrideSkips=0;
let arrangingToolbar=false,closeToolbar:(()=>void)|undefined;
let tableSelectionControl:ReturnType<typeof mountTableSelection>|undefined;
let stickyTableHeaders:ReturnType<typeof mountStickyTableHeaders>|undefined;
const toolbarSelection:{ids:Set<string>;anchor?:string}={ids:new Set()};
let closeCellDropdown:(()=>void)|undefined;
let mealPanel:ReturnType<typeof mountMealLog>|undefined,mealDay='',mealSheet='',mealSelected=false;
let cookingPanel:ReturnType<typeof mountCooking>|undefined,cookingSheet='',cookingBook='';
type PanelScroll={element:HTMLElement;top:number;left:number};
type RetainedSheetPanel={
  meal?:ReturnType<typeof mountMealLog>;cooking?:ReturnType<typeof mountCooking>;
  day:string;mealSelected:boolean;scroll:PanelScroll[];
};
const sheetPanels=new Map<string,RetainedSheetPanel>();
let sheetPanelsBook='';
function clearRetainedSheetPanels():void{
  for(const panel of sheetPanels.values()){panel.meal?.dispose();panel.cooking?.dispose();}
  sheetPanels.clear();
}
function restoreSheetPanel():PanelScroll[]|undefined{
  if(sheetPanelsBook!==book.id){clearRetainedSheetPanels();sheetPanelsBook=book.id;}
  for(const [id,panel]of sheetPanels)if(!book.sheets.some(sheet=>sheet.id===id)){
    panel.meal?.dispose();panel.cooking?.dispose();sheetPanels.delete(id);
  }
  const outgoing=mealPanel??cookingPanel,owner=mealPanel?mealSheet:cookingSheet;
  if(outgoing&&(referenceId||owner!==sheetId)){
    const scroll=[outgoing.element,...outgoing.element.querySelectorAll<HTMLElement>('*')]
      .filter(element=>element.scrollTop!==0||element.scrollLeft!==0)
      .map(element=>({element,top:element.scrollTop,left:element.scrollLeft}));
    sheetPanels.set(owner,{meal:mealPanel,cooking:cookingPanel,day:mealDay,mealSelected,scroll});
    outgoing.element.remove();
    mealPanel=undefined;cookingPanel=undefined;mealTextOwner=undefined;mealTextFailure=undefined;
    mealSheet='';cookingSheet='';cookingBook='';
  }
  if(referenceId||mealPanel||cookingPanel)return;
  const retained=sheetPanels.get(sheetId);if(!retained)return;
  sheetPanels.delete(sheetId);
  mealPanel=retained.meal;cookingPanel=retained.cooking;mealDay=retained.day;mealSelected=retained.mealSelected;
  if(mealPanel)mealSheet=sheetId;
  if(cookingPanel){cookingSheet=sheetId;cookingBook=book.id;}
  return retained.scroll;
}

function closeCooking():boolean{
  if(cookingPanel?.commit()===false)return false;
  cookingPanel?.dispose();cookingPanel=undefined;cookingSheet='';cookingBook='';
  if(!mealPanel)document.body.classList.remove('meal-log-open');
  render({preserveViewport:true});root.querySelector<HTMLElement>('#grid-scroll')?.focus({preventScroll:true});return true;
}
function openCooking():void{
  if(cookingPanel){closeCooking();return;}
  if(!commitDraft()||mealPanel&&!closeMealLog())return;
  try{
    const source=sheet(),tables=allTables(book).filter(table=>table.sheet===source.id);
    const matches=source.cooking?tables.filter(table=>table.id===source.cooking!.table):tables.filter(table=>['meals','frozenmeals23'].includes(table.name.trim().toLowerCase()));
    if(matches.length!==1)throw Error('Choose a sheet with one mapped Meals or FrozenMeals23 table before opening Cooking mode.');
    const frozenMapping=!source.cooking&&matches[0].name.trim().toLowerCase()==='frozenmeals23'?createFrozenMealsConfig(matches[0]):undefined;
    const mapping=frozenMapping?undefined:source.cooking??createCookingConfig(matches[0]);
    let initialRecipe:string|undefined;
    if(frozenMapping)frozenMealsContext(book,frozenMapping,engine);
    if(mapping){
      const context=cookingContext(book,mapping,engine),row=source.rows[selected.r]?.id,column=source.columns[selected.c]?.id;
      if(selectionKind==='cells'&&row&&context.table.columns.some(field=>field.column===column))initialRecipe=context.recipeForRow(row);
      if(!source.cooking&&!mutateMetadata('Remember Cooking mode field identities',()=>{source.cooking=clone(mapping);},[[...sheetPath(source),'cooking']],false,false))return;
    }
    cookingSheet=source.id;cookingBook=book.id;
    const sourceBook=book.id,sourceSheet=source.id;
    const context=()=>{
      if(book.id!==sourceBook)throw Error('The Cooking mode workbook changed. Reopen the panel before editing.');
      const current=allSheets(book).find(sheet=>sheet.id===sourceSheet);
      if(!current)throw Error('The Cooking mode source was removed. Restore it before editing.');
      if(frozenMapping){
        const context=frozenMealsContext(book,frozenMapping,engine);
        if(context.sheet.id!==current.id)throw Error('The frozen meals table changed sheets. Reopen the panel before editing.');
        return context;
      }
      if(!current.cooking)throw Error('The Cooking mode source was removed. Restore it before editing.');
      return cookingContext(book,current.cooking,engine);
    };
    const target=(row:string,field:CookingDisplayField,base:CookingBase)=>{
      const current=context(),column=current.fields.get(field);
      if(!column)throw Error('The Cooking mode field is no longer mapped.');
      if(base.sheet!==current.sheet.id||base.table!==current.table.id||base.row!==row||base.field!==column.id||base.column!==column.column)
        throw Error('The Cooking mode field mapping changed. Its newer target is retained; keep this draft, or press Escape to discard it before editing again.');
      if(JSON.stringify(current.read(row,field).cell)!==JSON.stringify(base.cell))
        throw Error('This recipe field changed in the table or another session. Its newer value is retained; keep this draft, or press Escape to discard the draft before editing again.');
      if(field==='reheat'&&JSON.stringify(cookingInputTarget(current,row,field))!==JSON.stringify(base.input))
        throw Error('The shared Reheat source changed. Its newer value is retained; keep this draft, or press Escape to discard it before editing again.');
      return {...current,column};
    };
    cookingPanel=mountCooking({
      frozenMeals:!!frozenMapping,initialRecipe,context,book:()=>book,sourceVersion:()=>generation,close:()=>{closeCooking();},error:flash,
      history:name=>{void action(name);},historyState:()=>({undo:!busy&&historyAvailable('undo'),redo:!busy&&historyAvailable('redo')}),
      write:(row,field,value,base)=>{
        const current=target(row,field,base);
        if(frozenMapping){
          const destination=field==='reheat'
            ?cellInputTarget(book,current.sheet,row,current.column.column)
            :{sheet:current.sheet,row,column:current.column.column};
          const ok=mutateCell(destination.sheet,destination.row,destination.column,()=>{
            const fresh=target(row,field,base);
            writeCellInput(fresh.sheet,row,fresh.column.column,value,field==='meal'||field==='reheat');
          },true);
          if(ok)cookingPanel?.refresh();return ok;
        }
        const unit=current.fields.get('unit')!,amount=current.fields.get('amount')!;
        const originalUnit=current.read(row,'originalUnit').value,unitValue=current.read(row,'unit').value;
        const inferred=field==='amount'&&value.trim()&&(unitValue===null||unitValue==='')&&typeof originalUnit==='string'&&originalUnit.trim()?originalUnit:undefined;
        const recipe=current.read(row,'marker').value===true;
        const literal=field==='meal'||field==='ingredient'||field==='unit'||!recipe&&(field==='date'||field==='portions');
        const ok=mutateCell(current.sheet,row,current.column.column,()=>{
          writeCellInput(current.sheet,row,current.column.column,value,literal);
          if(inferred)writeCellInput(current.sheet,row,unit.column,inferred,true);
        },true,[],inferred?[unit.column,amount.column]:[]);
        if(ok)cookingPanel?.refresh();return ok;
      },
      choices:(row,field)=>{
        const current=context(),column=current.fields.get(field)!;
        return current.sheet.validations.filter(rule=>rule.rows.includes(row)&&rule.columns.includes(column.column))
          .flatMap(rule=>validationChoices(book,rule,row,column.column,engine).choices);
      },
      choose:(row,field,choice,base)=>{
        const current=target(row,field,base);
        const ok=mutateCell(current.sheet,row,current.column.column,()=>{
          if(choice.binding)writeGridBinding(book,current.sheet,row,current.column.column,choice.binding);
          else writeCellInput(current.sheet,row,current.column.column,String(choice.value??''),true);
        },true);
        if(ok)cookingPanel?.refresh();return ok;
      }
    });
    render({preserveViewport:true});cookingPanel.refresh();
  }catch(error){flash(error);}
}
let panelMetadataGeneration=-1;
const mealManual=new Set<string>();
let mealFoodCopy:MealFoodCopy|undefined;
const mealCalculated=new Map<string,Map<string,{calculation:string;value:Cell['value']}>>();
document.addEventListener('pointerdown',event=>{if(event.target instanceof Element&&event.target.closest('#grid-scroll td,#grid-scroll th'))mealSelected=true;},{capture:true});
function mealView(pending=false,retainedRow?:string,page=0,pageSize?:number):MealLogView{
  const s=book.sheets.find(sheet=>sheet.id===mealSheet);
  if(!s)throw Error('The Meal log sheet was removed. Restore it before logging.');
  const context=mealLogContext(book,s,engine),block=context.blocks.find(block=>block.header===mealDay);
  if(!block)throw Error('The selected Meal log day header changed. Undo the change or reopen the correct day.');
  mealDay=block.header;
  const value=(row:string,field:MealField)=>mealLogFieldText(s,row,field,context.fields,engine);
  const rounded=(row:string,field:MealField)=>{
    const column=context.fields.get(field);if(!column)return'';
    const result=scalar(engine.cell(s.id,row,column.column));if(isFault(result))return result.error;
    if(result===null||typeof result==='string'&&!result.trim())return'';
    const number=typeof result==='number'||typeof result==='string'?numberValue(String(result)):undefined;
    return number===undefined?nutritionText(String(result)):numericCellText(number,getCell(s,row,column.column).format,nutritionCellDecimals(book,s,row,column.column));
  };
  const totals=(row:string)=>{
    const calories=rounded(row,'calories'),protein=rounded(row,'protein');
    return nutritionMetadata({calories,protein},['calories','protein']);
  };
  const numeric=numericKeyboardFields(book);
  const label=masterLogging(book,s).label,weightCell=getCell(s,block.header,label.column),weight=scalar(engine.cell(s.id,block.header,label.column)),config=mealLogConfig(book,s),needsNutrition=createMealNutritionReader(book,s,engine);
  const exercise=context.fields.get('notes'),exerciseCell=exercise?getCell(s,block.header,exercise.column):undefined;
  const candidates=pending?[...context.blocks].sort((a,b)=>{
    if(a.date===b.date)return 0;
    if(a.date===undefined)return 1;
    if(b.date===undefined)return-1;
    return b.date-a.date;
  }).flatMap(day=>day.rows.slice(1).filter(row=>row===retainedRow||needsNutrition(row)).map(row=>({row,day}))):block.rows.slice(1).map(row=>({row,day:block}));
  let visible=candidates;
  if(pending&&pageSize!==undefined){
    if(!Number.isSafeInteger(pageSize)||pageSize<1)throw Error('The Flat view page size is invalid.');
    const retained=retainedRow?candidates.findIndex(item=>item.row===retainedRow):-1;
    page=retained>=0?Math.floor(retained/pageSize):Math.max(0,Math.min(page,Math.ceil(candidates.length/pageSize)-1));
    visible=candidates.slice(page*pageSize,(page+1)*pageSize);
  }
  return{header:block.header,date:block.date===undefined?'Undated':displayExcelDate(block.date)??'Undated',dateValue:block.date,totals:totals(block.header),undo:historyAvailable('undo'),redo:historyAvailable('redo'),busy,
    ...(pending&&pageSize!==undefined?{rowCount:candidates.length,page}:{}),
    weight:{value:isFault(weight)?weight.error:quantityInputText(weight,weightCell.fractionInput),numeric:true,calculated:!!(weightCell.formula||weightCell.binding)},
    ...(exercise?{exercise:{value:value(block.header,'notes'),calculated:!!(exerciseCell?.formula||exerciseCell?.binding)}}:{}),
    fields:Object.fromEntries([...context.fields].map(([field,column])=>[field,{name:column.name,numeric:field==='weight'||field==='amount'||numeric.has(`${context.table.id}:${column.id}`)}])),
    rows:visible.map(({row,day})=>{
      const food=getCell(s,row,context.fields.get('food')!.column);
      const foodColumn=context.fields.get('food')!.column,manualPreference=(book.pickerSources[`default:${s.id}:${foodColumn}`]??book.pickerSources[`${s.id}:${foodColumn}`])==='manual';
      return{id:row,...(pending?{day:day.header,date:day.date===undefined?'Undated':displayExcelDate(day.date)??'Undated',dateValue:day.date}:{}),values:Object.fromEntries(mealFields.map(field=>[field,value(row,field)])),calculated:mealFields.filter(field=>{const column=context.fields.get(field);return!!column&&!!(getCell(s,row,column.column).formula||getCell(s,row,column.column).binding);}),manual:!food.binding&&!food.formula&&(mealManual.has(row)||manualPreference||!cellValidation(s,row,foodColumn)||food.value!==undefined&&food.value!==null&&food.value!==''),
        ...(food.binding?.table===config.meals?{meal:food.binding?.row}:{}),...(food.binding?.table===config.ingredients?.table?{ingredient:food.binding?.row}:{}),needsNutrition:needsNutrition(row),totals:totals(row)};
    })};
}
function selectMealField(row:string,field:MealLogInputField,repaint=false):void{
  const s=sheet(),column=field==='dayWeight'?masterLogging(book,s).label:mealLogContext(book,s,engine).fields.get(field==='dayExercise'?'notes':field);
  if(!column||!s.rows.some(item=>item.id===row))return;
  const next={r:s.rows.findIndex(item=>item.id===row),c:s.columns.findIndex(item=>item.id===column.column)},changed=selected.r!==next.r||selected.c!==next.c;
  selected=next;
  mealSelected=true;
  anchor={...selected};selectionKind='cells';extraSelections=[];scrollTarget={row:selected.r,contextRows:0,align:'nearest'};
  if(repaint)render({preserveViewport:true});else if(changed)refreshSelection(false);
}
function closeMealLog(renderImmediately=true):boolean{
  if(mealPanel?.prepareToLeave()===false)return false;
  try{if(mealPanel?.tableMode&&!mealPanel.commit())return false;}catch(error){flash(error);return false;}
  if(committedTextEditor?.target.editor==='meal')dismissCommittedTextEditor();
  closeCellDropdown?.();mealPanel?.dispose();mealPanel=undefined;mealTextOwner=undefined;mealTextFailure=undefined;document.body.classList.remove('meal-log-open');if(renderImmediately){render({preserveViewport:true});root.querySelector<HTMLElement>('#grid-scroll')?.focus({preventScroll:true});}
  return true;
}
function chooseMealDay(date:number):void{
  const s=sheet();
  if(mutate('Open meal logging day',()=>{
    mealDay=createMasterDay(book,s,false,tableSelectionMode,{date,advance:false}).row;
    const {label}=masterLogging(book,s);selected={r:s.rows.findIndex(row=>row.id===mealDay),c:s.columns.findIndex(column=>column.id===label.column)};anchor={...selected};scrollTarget=selected.r;
  }))mealPanel?.refresh();
}
function addMealFood(after?:string):void{
  const s=sheet(),table=after?mealLogContext(book,s,engine).table:undefined;let row='';
  if(mutate('Add food',()=>{
    row=addMasterFood(book,s,mealDay,after?{after}:undefined);
    if(after&&table){
      const previous=book.foodCapture?.loggedDetails?.[`${table.id}:${after}`];
      if(previous)(captureData(book).loggedDetails??={})[`${table.id}:${row}`]=clone(previous);
    }
    const field=masterLogging(book,s).food!;
    selected={r:s.rows.findIndex(item=>item.id===row),c:s.columns.findIndex(column=>column.id===field.column)};anchor={...selected};selectionKind='cells';extraSelections=[];scrollTarget={row:selected.r,contextRows:0,align:'nearest'};
  })){mealPanel?.refresh();mealPanel?.startFood(row);}
}
function openMealCalendar(button:HTMLButtonElement):void{
  closeCellDropdown?.();
  const block=mealLogContext(book,sheet(),engine).blocks.find(block=>block.header===mealDay);
  const close=openPanelDatePicker(button,{label:'Log date',value:block?.date,choose:chooseMealDay,error:flash,closed:()=>{if(closeCellDropdown===close)closeCellDropdown=undefined;}});
  closeCellDropdown=close;
}
function refreshMealLogToolbar():void{
  for(const [id,tab]of [['meal-log','formal'],['meal-draft','draft']] as const)root.querySelector(`#${id}`)?.setAttribute('aria-pressed',String(mealPanel?.tab===tab));
  root.querySelector('[data-action="ingredients-table"]')?.setAttribute('aria-pressed',String(mealPanel?.tableMode));
}
function isIngredientsSheet(s:Sheet):boolean{
  return ingredientSheet(book,s);
}
function isMealsSheet(s:Sheet):boolean{
  return allTables(book).some(table=>table.sheet===s.id&&(s.cooking?.table===table.id||table.name.trim().toLowerCase()==='meals'));
}
function prepareFoodCapture():boolean{
  return!!book.foodCapture||mutateMetadata('Initialize draft foods',()=>{captureData(book);},[['foodCapture']],false,false);
}
function prepareCaptureIngredients():boolean{
  if(!prepareFoodCapture())return false;
  const mapping=ingredientMapping(book);
  const stored=book.foodCapture!.ingredientMappings.find(item=>item.table===mapping.table);
  const table=allTables(book).find(table=>table.id===mapping.table);
  if(book.catalogMigrations?.includes(ingredientNotesLayoutMigration)&&stored&&(['notes','raw'] as const).every(field=>stored.fields[field]&&table?.columns.some(column=>column.id===stored.fields[field])))return true;
  return mutate('Prepare Ingredient Raw and Notes fields',{apply:()=>{ensureIngredientFields(book,mapping);},retainCatalogMigrations:true});
}
function prepareNutritionBatch(flow:NutritionFlow='master'):boolean{
  if(!(flow==='meals'?prepareFoodCapture():prepareCaptureIngredients()))return false;
  const stored=nutritionFlow(book,flow);
  return!!stored?.builder||mutateMetadata('Start nutrition batch',()=>{
    const data=ensureNutritionFlow(book,flow);
    data.builder=newNutritionBatch(book,flow==='ingredients'?[]:[captureData(book).selectedDate??localToday()],data.promptTemplate??defaultNutritionPrompt,engine,flow);
    data.converter=newConverterState(data.builder.id,data.converter?.standalone);
  },[...(stored?[nutritionFlowPath(flow,'builder'),nutritionFlowPath(flow,'converter')]:[nutritionFlowPath(flow)]),...(flow==='meals'&&(book.foodCapture?.schema??1)<3?[['foodCapture','schema']]:[])],false,false,true);
}
let nutritionSourceVersion=0,nutritionApplying=false;
type NutritionBookSession={token:symbol;book:string};
let nutritionBookSession=Symbol('Nutrition workbook session');
let nutritionReplacementPending:NutritionBookSession|undefined;
const nutritionSessionMessage='The workbook changed or is being replaced. Reopen Get nutrition before continuing.';
function captureNutritionSession():NutritionBookSession{return{token:nutritionBookSession,book:book.id};}
function isNutritionSessionCurrent(source:NutritionBookSession,allowPending=false):boolean{
  return source.token===nutritionBookSession&&source.book===book.id&&(allowPending||nutritionReplacementPending?.token!==source.token);
}
function assertNutritionSession(source:NutritionBookSession,allowPending=false):void{
  if(!isNutritionSessionCurrent(source,allowPending))throw Error(nutritionSessionMessage);
}
function checkNutritionSession(source:NutritionBookSession):boolean{
  if(isNutritionSessionCurrent(source))return true;
  flash(nutritionSessionMessage);return false;
}
function nutritionTemplates(flow:NutritionFlow,session:NutritionBookSession,isActive:()=>boolean,attachment=false):NutritionTemplateHost{
  let loaded:NutritionTemplateContext|undefined,pending:NutritionTemplateContext|undefined;
  const available=()=>{
    assertNutritionSession(session);
    if(!isActive()||privateCopyOpen||comparisonActive||incomingPublicationFailed)throw Error('Reopen the active editable nutrition flow before using saved templates.');
    if(attachment&&(nutritionFlow(book,flow)?.builder?.promptMode==='photo'||!nutritionFlow(book,flow)?.builder?.photoAttachment?.enabled))throw Error('Select Text mode and Attach photo before using its saved templates.');
  };
  const capture=()=>{available();return captureNutritionTemplateContext(book,flow,displayedVersion);};
  const assertCurrent=(context:NutritionTemplateContext)=>{
    available();assertNutritionTemplateContext(context,book,flow,displayedVersion);
  };
  const provider=createNutritionTemplateHost({
    defaultTemplate:attachment?defaultPhotoAttachment:defaultNutritionPrompt,
    connection:()=>{assertNutritionSession(session);return nutritionTemplateConnection.current();},
    name:(initial,accept)=>{
      const context=capture();
      askText('Template name',initial,name=>{try{assertCurrent(context);accept(name);}catch(error){flash(error);}});
    },
    selection:{
      get:()=>{assertNutritionSession(session);const data=nutritionFlow(book,flow),selection=attachment?data?.photoAttachment?.selection:data?.templateSelection;return selection&&clone(selection);},
      choose:(selection,text)=>{
        if(selection.kind==='saved'){
          if(!loaded)throw Error('Load saved templates before choosing one.');
          assertCurrent(loaded);
        }else capture();
        pending=undefined;
        if(attachment)return mutateMetadata('Choose photo attachment template',()=>{
          setNutritionPhotoAttachment(book,flow,{template:text,selection});validateBookMetadata(book);
        },[nutritionFlowPath(flow,'photoAttachment'),nutritionFlowPath(flow,'templateSelection'),nutritionFlowPath(flow,'builder')],false,false,true);
        return mutateMetadata('Choose nutrition template',()=>{
          chooseNutritionTemplate(book,flow,selection,text);validateBookMetadata(book);
        },[nutritionFlowPath(flow,'templateSelection'),nutritionFlowPath(flow,'promptTemplate'),nutritionFlowPath(flow,'builder')],false,false,true);
      },
      record:selection=>{
        const context=pending;pending=undefined;
        if(!context)throw Error('No verified template save belongs to this nutrition batch.');
        assertCurrent(context);
        if(attachment)return mutateMetadata('Record saved photo attachment template',()=>{
          setNutritionPhotoAttachment(book,flow,{selection});validateBookMetadata(book);
        },[nutritionFlowPath(flow,'photoAttachment'),nutritionFlowPath(flow,'builder')],false,false,true);
        return mutateMetadata('Record saved nutrition template',()=>{
          recordNutritionTemplateSelection(book,flow,selection);validateBookMetadata(book);
        },[nutritionFlowPath(flow,'templateSelection')],false,false,true);
      }
    }
  });
  return{
    ...provider,
    load:async()=>{
      const context=capture(),connection=nutritionTemplateConnection.current();loaded=undefined;pending=undefined;
      try{
        const source=await provider.load();assertCurrent(context);loaded=context;return source;
      }catch(error){
        await rejectNutritionTemplateAuthentication(error,connection,nutritionTemplateConnection.current(),rejectPrivateCredential);
        throw error;
      }
    },
    save:async(source,change,assertPanel)=>{
      const context=capture(),connection=nutritionTemplateConnection.current();pending=undefined;
      try{
        const receipt=await provider.save(source,change,()=>{assertCurrent(context);assertPanel();});
        try{assertCurrent(context);pending=context;return receipt;}
        catch(error){throw new Error('The template was saved and verified remotely, but its nutrition context changed before the local receipt was accepted. Reload and check before saving again.',{cause:error});}
      }catch(error){
        await rejectNutritionTemplateAuthentication(error,connection,nutritionTemplateConnection.current(),rejectPrivateCredential);
        throw error;
      }
    }
  };
}
class NutritionReplacementCommittedError extends Error{
  constructor(readonly failures:unknown[]){
    super('The workbook was saved, but its view could not refresh. Editing and autosave are paused. Preserve unsaved work before reopening this page. '+failures.map(error=>error instanceof Error?error.message:String(error)).join('; '),{cause:failures[0]});
  }
}
async function replaceNutritionWorkbook(source:NutritionBookSession,replace:()=>Promise<LocalState>,publish:()=>void|Promise<void>,options?:{allowUnsaved?:boolean}):Promise<void>{
  assertNutritionSession(source);
  if(nutritionReplacementPending)throw Error('Wait for the current workbook replacement to finish.');
  if(mealPanel?.prepareToLeave()===false)throw Error('Finish the active text composition before replacing the workbook.');
  const panel=mealPanel,wasInert=panel?.element.inert??false;
  const version=state.version,currentGeneration=generation,saveTail=saving,navigationTail=navigationSaving;
  nutritionReplacementPending=source;
  if(panel)panel.element.inert=true;
  try{
    await Promise.all([saveTail,navigationTail]);
    assertNutritionSession(source,true);
    if(saving!==saveTail||navigationSaving!==navigationTail||state.version!==version||generation!==currentGeneration||!options?.allowUnsaved&&(savedGeneration!==generation||navigationError))throw Error('Local changes or navigation changed while preparing replacement. Review the current workbook before retrying.');
    state=await replace();
    nutritionBookSession=Symbol('Nutrition workbook session');
    stagedNutritionSaves.clear();acceptedNutritionMemory.clear();
    nutritionTemplateConnection.replace();
    const failures:unknown[]=[];
    const pausePublication=()=>{incomingPublicationFailed=true;root.inert=true;clearTimeout(saveTimer);clearTimeout(privateSyncTimer);};
    try{closeCellDropdown?.();}catch(error){failures.push(error);}
    try{mealPanel?.dispose();}catch(error){failures.push(error);}
    mealPanel=undefined;document.body.classList.remove('meal-log-open');
    if(failures.length)pausePublication();
    try{await publish();}catch(error){failures.push(error);}
    if(failures.length){
      pausePublication();
      throw new NutritionReplacementCommittedError(failures);
    }
  }finally{nutritionReplacementPending=undefined;if(panel)panel.element.inert=wasInert;}
}
function stageNutritionReview(next:ConverterState,flow:NutritionFlow='master',source=captureNutritionSession()):void{
  assertNutritionSession(source);
  validateConverterState(next);
  const data=nutritionFlow(book,flow);
  const request=nutritionResponseRequest(book,next.batch);
  if(!request&&(next.batch!==''||data?.builder))throw Error('This review has no known captured nutrition request.');
  if(!request&&data?.converter?.status==='applied'){
    const tracked=(state:ConverterState)=>JSON.stringify({...state,mode:undefined,standalone:undefined,paste:undefined,recoveryDraft:undefined});
    if(tracked(data.converter)!==tracked(next))throw Error('This review was already applied. Undo it or start a new batch before editing.');
  }
  const historyPaths:Patch['path'][]=[];
  if(request&&data){
    const reviews=[next,...(data.converter&&data.converter.batch!==next.batch?[data.converter]:[])];
    for(const review of reviews){
      const captured=nutritionResponseRequest(book,review.batch);
      if(!captured)continue;
      const origin=captured.scope??'master',owner=nutritionFlow(book,origin),history=owner?.requestHistory??[],index=history.findIndex(entry=>entry.id===review.batch);
      if(review!==next&&(request.scope??'master')!==flow&&!captured.generated&&origin===flow&&owner?.builder?.id===captured.id&&owner.builderRequest===undefined&&index<0)continue;
      if(index>=0)historyPaths.push(nutritionFlowPath(origin,'requestHistory',index,'converter'));
      else if(review!==next||origin!==flow)historyPaths.push(nutritionFlowPath(origin,'requestHistory'));
      if(origin!==flow&&owner?.converter?.batch===review.batch)historyPaths.push(nutritionFlowPath(origin,'converter'));
    }
  }
  const paths=data?[nutritionFlowPath(flow,'converter'),...historyPaths,...(hasConverterValues(next)?[['foodCapture','schema']]:[]),...(next.recoveryDraft?[nutritionFlowPath(flow,'templateSelection')]:[])]:[nutritionFlowPath(flow)];
  const distinctPaths=paths.filter((path,index)=>!paths.some((parent,other)=>other!==index&&parent.length<=path.length&&parent.every((part,offset)=>part===path[offset])&&(parent.length<path.length||other<index)));
  if(!mutateMetadata('Edit nutrition response',()=>{
    if(request)stageNutritionRequestReview(book,next,flow);
    else{
      const state=ensureNutritionFlow(book,flow);
      if(next.recoveryDraft)state.templateSelection={...(state.templateSelection??{kind:'builtin'}),recovery:1};
      state.converter=clone(next);
    }
  },distinctPaths,false,false,true))throw Error(error||'The nutrition review could not be staged.');
}
function beginLoggedCorrection(table:Parameters<typeof beginLoggedNutritionCorrection>[1],input:{raw:string;html:string},flow:NutritionFlow,source:ReturnType<typeof captureNutritionSession>):ConverterState{
  assertNutritionSession(source);
  const request=nutritionResponseRequest(book,table.batch??'');
  if(!request)throw Error('The logged correction has no known captured request.');
  const scopes=new Set<NutritionFlow>([flow,request.scope??'master']),outgoing=nutritionFlow(book,flow)?.converter;
  if(outgoing){const previous=nutritionResponseRequest(book,outgoing.batch);if(previous)scopes.add(previous.scope??'master');}
  const paths=[...scopes].flatMap(scope=>[nutritionFlowPath(scope,'converter'),nutritionFlowPath(scope,'requestHistory')]);
  let next:ConverterState|undefined;
  if(!mutateMetadata('Review logged nutrition correction',()=>{
    next=beginLoggedNutritionCorrection(book,table,input,flow);
  },paths,false,false,true))throw Error(error||'The logged correction could not be staged.');
  if(!next)throw Error('The logged correction did not produce a review.');
  return next;
}
function recoverNutritionResponse(batch:NutritionBatch,review:ConverterState,flow:NutritionFlow,source:ReturnType<typeof captureNutritionSession>):ConverterState{
  assertNutritionSession(source);
  const outgoing=nutritionFlow(book,flow)?.converter,request=outgoing?nutritionResponseRequest(book,outgoing.batch):undefined;
  const origin=request?.scope??'master';
  const paths=[nutritionFlowPath(flow,'converter'),nutritionFlowPath(flow,'requestHistory'),nutritionFlowPath(flow,'templateSelection'),
    ...(request&&origin!==flow?[nutritionFlowPath(origin,'converter'),nutritionFlowPath(origin,'requestHistory')]:[])];
  if(!mutateMetadata('Recover nutrition response',()=>stageNutritionRecovery(book,batch,review,flow),
    paths,false,false,true))throw Error(error||'The recovered request could not be staged.');
  const next=nutritionFlow(book,flow)?.converter;
  if(!next)throw Error('The recovered request did not produce a review.');
  return clone(next);
}
async function saveNutritionReview(next:ConverterState,flow:NutritionFlow='master',source=captureNutritionSession()):Promise<void|ConverterMemorySave>{
  try{
  assertNutritionSession(source);
  const staged=stagedNutritionSave(next,flow);
  if(staged){
    assertNutritionSession(staged.session);
    let signature:string;
    if(next.mode==='untracked'&&next.standalone)signature=standaloneSignature(standaloneReview(next.standalone));
    else{
      const request=nutritionResponseRequest(book,next.batch);
      if(!request)throw Error('The staged Add has no matching nutrition request.');
      signature=converterSignature(importTableReview(next,request));
    }
    if(signature!==staged.signature)throw Error('The edited review no longer matches its staged Add. Nothing will be reapplied.');
    assertStagedNutritionTargets(staged);
  }
  const captured=nutritionResponseRequest(book,next.batch),request=captured?clone(captured):undefined;
  const check=()=>{
    const state=nutritionFlow(book,flow),current=nutritionResponseRequest(book,next.batch);
    if(state?.converter?.batch!==next.batch||(request?!current||!sameNutritionRequest(request,current):next.batch!==''||!!state?.builder))throw Error('The selected nutrition request changed while saving. Reopen its matching review.');
  };
  check();
  let result:void|ConverterMemorySave;
  try{result=await saveConverterCapture('Save nutrition response',source);if(staged)assertStagedNutritionTargets(staged);}
  catch(cause){if(staged)staged.error=cause;throw cause;}
  try{check();}catch(cause){if(staged)staged.error=cause;throw cause;}
  finishNutritionSave(next,flow,staged,result);
  return result;
  }catch(cause){retainAcceptedNutritionError(next,flow,cause);throw cause;}
}
type StagedNutritionSave={session:NutritionBookSession;signature:string;receipt:Parameters<typeof nutritionReceiptTargetSnapshot>[1]&{id:string};snapshot:string;error?:unknown;
  current?:{book:Workbook;generation:number;day:number;engine:Engine;reader:Engine;snapshot:string};
  saved?:{book:Workbook;version:number;day:number;snapshot:string}};
const stagedNutritionSaves=new Map<string,StagedNutritionSave>();
const acceptedNutritionMemory=new Map<string,{session:NutritionBookSession;signature:string;receipt:string;error?:unknown}>();
function stagedNutritionKey(review:ConverterState,flow:NutritionFlow):string{
  return`${flow}:${review.mode??'tracked'}:${review.mode==='untracked'?review.standalone?.operation:review.batch}`;
}
function stagedNutritionSave(review:ConverterState|undefined,flow:NutritionFlow):StagedNutritionSave|undefined{
  if(!review||(review.mode==='untracked'?review.standalone?.status:review.status)!=='applied')return;
  return stagedNutritionSaves.get(stagedNutritionKey(review,flow));
}
function finishNutritionSave(review:ConverterState,flow:NutritionFlow,staged:StagedNutritionSave|undefined,outcome:void|ConverterMemorySave):void{
  const key=stagedNutritionKey(review,flow);
  if(outcome&&staged)acceptedNutritionMemory.set(key,{session:staged.session,signature:staged.signature,receipt:staged.receipt.id});
  else if(!outcome)acceptedNutritionMemory.delete(key);
  else{const accepted=acceptedNutritionMemory.get(key);if(accepted)delete accepted.error;}
  if(staged)stagedNutritionSaves.delete(key);
}
function retainAcceptedNutritionError(review:ConverterState,flow:NutritionFlow,cause:unknown):void{
  const accepted=acceptedNutritionMemory.get(stagedNutritionKey(review,flow));
  if(accepted)accepted.error=cause;
}
function assertStagedNutritionTargets(staged:StagedNutritionSave):void{
  assertNutritionSession(staged.session);
  try{
    const day=localToday(),previous=staged.current;
    if(!previous||previous.book!==book||previous.generation!==generation||previous.day!==day||previous.engine!==engine){
      // A midnight reader is independent of the App Engine's invalidation cache.
      const reader=previous&&previous.engine===engine&&(previous.day!==day||previous.reader!==engine)?new Engine(book):engine;
      staged.current={book,generation,day,engine,reader,snapshot:nutritionReceiptTargetSnapshot(book,staged.receipt,reader)};
    }
    if(staged.current!.snapshot!==staged.snapshot)throw Error('The staged Add rows or their linked values changed. Nothing will be reapplied or overwritten.');
  }catch(cause){staged.error=cause;throw cause;}
}
function nutritionAppliedSaved(review:ConverterState,flow:NutritionFlow):boolean|undefined{
  const staged=stagedNutritionSave(review,flow);
  if(!staged)return;
  try{
    assertNutritionSession(staged.session);
    const receipts=review.mode==='untracked'?state.book.foodCapture?.nutritionImports:state.book.foodCapture?.nutritionReceipts;
    if(!receipts?.some(receipt=>receipt.signature===staged.signature&&('operation'in receipt?receipt.operation===review.standalone?.operation:receipt.batch===review.batch)))return false;
    assertStagedNutritionTargets(staged);
    const day=localToday(),previous=staged.saved;
    if(!previous||previous.book!==state.book||previous.version!==state.version||previous.day!==day)staged.saved={book:state.book,version:state.version,day,snapshot:nutritionReceiptTargetSnapshot(state.book,staged.receipt)};
    if(staged.saved!.snapshot!==staged.snapshot)throw Error('The saved receipt targets no longer match this staged Add.');
    return true;
  }catch(cause){staged.error=cause;return false;}
}
function nutritionAppliedInMemory(review:ConverterState,flow:NutritionFlow):boolean|undefined{
  const accepted=acceptedNutritionMemory.get(stagedNutritionKey(review,flow));
  if(!accepted||!(store.connectionError instanceof MissingLocalDatabaseError)||!checkNutritionSession(accepted.session))return;
  const receipts=review.mode==='untracked'?book.foodCapture?.nutritionImports:book.foodCapture?.nutritionReceipts;
  return receipts?.some(receipt=>receipt.id===accepted.receipt&&receipt.signature===accepted.signature&&('operation'in receipt?receipt.operation===review.standalone?.operation:receipt.batch===review.batch))??false;
}
function visibleConverterError(cause:unknown,flow?:NutritionFlow):HTMLElement|undefined{
  if(!mealPanel||mealPanel.element.hidden)return;
  const selector=flow?`[data-nutrition-flow="${flow}"]:not([hidden])`:'[data-nutrition-flow]:not([hidden])';
  const review=mealPanel.element.querySelector<HTMLElement>(`[data-capture-view="nutrition"]:not([hidden]) ${selector} [data-converter]:not([hidden]) [data-convert-status]:not([hidden])`);
  const message=(cause instanceof Error?cause.message:String(cause)).replace(/\r\n?/g,'\n').trim();
  if(!message||!review||review.closest('[hidden]')||review.dataset.convertError!==message)return;
  return visiblePanelStatus(review)?review:undefined;
}
function visiblePanelStatus(review:HTMLElement):boolean{
  const bounds=review.getBoundingClientRect(),viewport=touchViewport();
  let left=viewport.left,right=left+viewport.width,top=viewport.top,bottom=viewport.bottom;
  for(let parent=review.parentElement;parent;parent=parent.parentElement){
    const style=getComputedStyle(parent),clip=parent.getBoundingClientRect();
    if(/^(auto|scroll|hidden|clip)$/.test(style.overflowX)){left=Math.max(left,clip.left+parent.clientLeft);right=Math.min(right,clip.left+parent.clientLeft+parent.clientWidth);}
    if(/^(auto|scroll|hidden|clip)$/.test(style.overflowY)){top=Math.max(top,clip.top+parent.clientTop);bottom=Math.min(bottom,clip.top+parent.clientTop+parent.clientHeight);}
  }
  return bounds.width>0&&bounds.height>0&&bounds.left>=left&&bounds.right<=right&&bounds.top>=top&&bounds.bottom<=bottom;
}
function reportDraftLoggingError(cause:unknown):void{
  const review=mealPanel?.element.querySelector<HTMLElement>('#meal-log-draft:not([hidden]) [data-draft-receipt]:not([hidden])');
  const message=cause instanceof Error?cause.message:String(cause);
  if(review&&!mealPanel?.element.hidden&&!review.closest('[hidden]')&&review.dataset.draftLoggingError===message&&visiblePanelStatus(review)){
    if(lastFlashCause===cause&&error===message){error='';renderStatus();}else renderSaveStatus();
  }else flash(cause);
}
async function saveCaptureDurably(label:string,source=captureNutritionSession(),inlineError=false):Promise<void>{
  assertNutritionSession(source);
  if(mealPanel?.prepareToLeave()===false)throw Error('Finish the active text composition before saving these changes.');
  const id=book.id,target=generation;
  await flush(label,undefined,source,inlineError);
  assertNutritionSession(source);
  if(book.id!==id||savedGeneration<target)throw store.connectionError??Error(error||'These changes are not saved. Retry saving before continuing.');
  if(error&&!inlineError){error='';renderStatus();}
}
const nutritionMemoryWarning='Local storage is unavailable. Changes are retained in current memory only. Keep this page open and download an independent backup.';
async function saveConverterCapture(label:string,source:NutritionBookSession):Promise<void|ConverterMemorySave>{
  try{await saveCaptureDurably(label,source,true);}
  catch(cause){
    if(!(cause instanceof MissingLocalDatabaseError)||cause!==store.connectionError)throw cause;
    assertNutritionSession(source);
    return{storage:'memory',message:nutritionMemoryWarning};
  }
}
async function applyNutritionReview(review:ConverterReview,flow:NutritionFlow='master',session=captureNutritionSession()):Promise<unknown>{
  assertNutritionSession(session);
  if(busy||nutritionApplying)throw Error('Wait for the current save or sync to finish.');
  nutritionApplying=true;busy=true;renderStatus();
  try{
    await saveConverterCapture('Save nutrition review before applying',session);
    const data=captureData(book),workflow=nutritionFlow(book,flow),saved=workflow?.converter,batch=saved?nutritionResponseRequest(book,saved.batch):undefined;
    if(!batch||!saved||saved.batch!==batch.id||converterSignature(importTableReview(saved,batch))!==converterSignature(review))throw Error('The saved nutrition review changed. Validate the current review before applying.');
    const source=book,sourceGeneration=generation,sourceDisplayVersion=displayedVersion,sourceNutritionVersion=nutritionSourceVersion;
    const prepared=await prepareCertifiedNutritionApply(source,batch,review,data.nutritionReceipts??[]);
    assertNutritionSession(session);
    if(book!==source||generation!==sourceGeneration||displayedVersion!==sourceDisplayVersion||nutritionSourceVersion!==sourceNutritionVersion||nutritionFlow(book,flow)?.converter!==saved)throw Error('The nutrition source changed during validation. Validate the current review before applying.');
    if(!prepared.alreadyApplied){
      prepared.receipt.response={raw:saved.raw,html:saved.html,...(saved.parsed?{parsed:clone(saved.parsed)}:{})};
      const next=captureData(prepared.book),appliedReview:ConverterState={...clone(saved),status:'applied'};
      delete appliedReview.error;(next.nutritionReceipts??=[]).push(prepared.receipt);
      stageNutritionRequestReview(prepared.book,appliedReview,flow);
      validateBook(prepared.book);
      const staged:StagedNutritionSave={session,signature:prepared.receipt.signature,receipt:prepared.receipt,snapshot:nutritionReceiptTargetSnapshot(prepared.book,prepared.receipt)};
      busy=false;
      const applied=mutate('Apply reviewed nutrition',()=>{book=prepared.book;},false,undefined,{source,prepared,flow});
      busy=true;
      if(!applied)throw Error(error||'Nutrition could not be applied. No partial result was accepted.');
      stagedNutritionSaves.set(stagedNutritionKey(appliedReview,flow),staged);
    }
    const staged=stagedNutritionSave(nutritionFlow(book,flow)?.converter,flow);
    let outcome:void|ConverterMemorySave;
    try{if(staged)assertStagedNutritionTargets(staged);outcome=await saveConverterCapture('Apply reviewed nutrition',session);if(staged)assertStagedNutritionTargets(staged);}
    catch(cause){if(staged)staged.error=cause;throw cause;}
    finishNutritionSave(nutritionFlow(book,flow)!.converter!,flow,staged,outcome);
    if(outcome)return outcome;
    return prepared.receipt;
  }finally{nutritionApplying=false;busy=false;renderStatus();mealPanel?.refresh();}
}
async function applyStandaloneNutrition(review:StandaloneReview,flow:NutritionFlow='master',session=captureNutritionSession()):Promise<unknown>{
  assertNutritionSession(session);
  if(busy||nutritionApplying)throw Error('Wait for the current save or sync to finish.');
  nutritionApplying=true;busy=true;renderStatus();
  try{
    await saveConverterCapture('Save new table review before adding',session);
    const data=captureData(book),workflow=nutritionFlow(book,flow),saved=workflow?.converter,request=saved?nutritionResponseRequest(book,saved.batch):undefined;
    if(!saved||saved.mode!=='untracked'||!request&&(saved.batch!==''||!!workflow?.builder)||!saved.standalone||JSON.stringify(standaloneReview(saved.standalone))!==JSON.stringify(review))throw Error('The saved new table review changed. Review the current Add before continuing.');
    const prepared=prepareStandaloneImport(book,review,data.nutritionImports??[]);
    if(!prepared.alreadyApplied){
      const next=captureData(prepared.book);(next.nutritionImports??=[]).push(prepared.receipt);
      ensureNutritionFlow(prepared.book,flow).converter={...clone(saved),standalone:{...clone(saved.standalone),status:'applied'}};
      validateBook(prepared.book);
      const staged:StagedNutritionSave={session,signature:prepared.receipt.signature,receipt:prepared.receipt,snapshot:nutritionReceiptTargetSnapshot(prepared.book,prepared.receipt)};
      busy=false;
      const applied=mutate('Add reviewed nutrition table',()=>{book=prepared.book;});
      busy=true;
      if(!applied)throw Error(error||'The table could not be added. No partial result was accepted.');
      stagedNutritionSaves.set(stagedNutritionKey(nutritionFlow(book,flow)!.converter!,flow),staged);
    }
    const staged=stagedNutritionSave(nutritionFlow(book,flow)?.converter,flow);
    let outcome:void|ConverterMemorySave;
    try{if(staged)assertStagedNutritionTargets(staged);outcome=await saveConverterCapture('Save added nutrition table',session);if(staged)assertStagedNutritionTargets(staged);}
    catch(cause){if(staged)staged.error=cause;throw cause;}
    finishNutritionSave(nutritionFlow(book,flow)!.converter!,flow,staged,outcome);
    if(outcome)return outcome;
    return prepared.receipt;
  }finally{nutritionApplying=false;busy=false;renderStatus();mealPanel?.refresh();}
}
const photoPreviewCache=new Map<string,Promise<Blob>>();
let photoPreviewWork:Promise<unknown>=Promise.resolve();
const privatePhotos=createPrivatePhotoUI({
  book:()=>book,defaults:()=>state.sync,dialog,error:flash,changed:()=>mealPanel?.refresh(),
  original:async photo=>(pendingPhotoBlobs.get(photo.id)??await store.photo(photo.id,photo)).blob,
  accept:async(entries,bookId)=>{
    if(busy)throw Error('Wait for the current save or sync before downloading photos.');
    const check=()=>{
      if(book.id!==bookId)throw Error('The workbook changed during the photo download. Nothing was attached.');
      for(const entry of entries){
        const current=book.foodCapture?.photos.find(photo=>photo.id===entry.metadata.id),expected=entry.expected;
        if(Boolean(current)!==Boolean(expected)||current&&expected&&(['id','digest','mime','bytes','name','date'] as const).some(field=>current[field]!==expected[field]))throw Error('Local photo metadata changed during download. Refresh and review it before retrying.');
        if(current&&(current.digest!==entry.file.digest||current.bytes!==entry.file.bytes||current.mime!==entry.file.mime))throw Error('A different photo uses this identity locally. No original or metadata was replaced.');
      }
    };
    check();
    const added=entries.filter(entry=>!entry.expected);
    if(added.length){
      if(!prepareFoodCapture()||!mutateMetadata('Download private food photos',()=>{
        for(const {metadata:photo}of added)captureData(book).photos.push({id:photo.id,name:photo.name,date:photo.date,mime:photo.mime,bytes:photo.bytes,digest:photo.digest});
      },[['foodCapture','photos']],false,false,true))throw Error(error||'Downloaded photos could not be attached.');
    }
    for(const {file}of entries)pendingPhotoBlobs.set(file.id,file);
    busy=true;renderStatus();
    try{
      if(added.length)await saveCaptureDurably('Download private food photos');
      else{
        await saveCaptureDurably('Save local edits before restoring photo originals');
        check();await store.restorePhotoOriginals(bookId,state.version,entries.map(({file})=>file));syncPhotoCheckKey='';
      }
      photoUI.invalidate();
    }finally{busy=false;renderStatus();mealPanel?.refresh();}
  }
});
const photoUI=createPhotoUI({
  book:()=>book,date:()=>book.foodCapture?.selectedDate??localToday(),dialog,error:flash,
  privateGallery:privatePhotos.open,privateStatus:privatePhotos.status,
  original:async photo=>(pendingPhotoBlobs.get(photo.id)??await store.photo(photo.id,photo)).blob,
  preview:photo=>{
    const key=photo.id+':'+photo.digest,existing=photoPreviewCache.get(key);if(existing)return existing;
    const work=photoPreviewWork.then(async()=>makePhotoThumbnail((pendingPhotoBlobs.get(photo.id)??await store.photo(photo.id,photo)).blob));
    // Keep decoding serial; callers still receive and display the original rejection.
    photoPreviewWork=work.catch(()=>undefined);photoPreviewCache.set(key,work);
    while(photoPreviewCache.size>48)photoPreviewCache.delete(photoPreviewCache.keys().next().value!);
    void work.catch(()=>{if(photoPreviewCache.get(key)===work)photoPreviewCache.delete(key);});
    return work;
  },
  add:async(files,scope,acquisition)=>{
    if(files.length>8)throw Error('Choose at most eight photos at a time.');
    checkPhotoScope(scope);
    const prepared:{photo:PhotoBlob;name:string}[]=[];
    for(const file of files){
      const photo=await inspectPhoto(uid(),file);
      prepared.push({photo,name:file.name||'Camera photo.jpg'});
    }
    checkPhotoScope(scope);
    if(!prepareFoodCapture())throw Error(error||'Photo capture could not be prepared.');
    const paths:Patch['path'][]=[['foodCapture','photos'],['foodCapture','foods'],['foodCapture','ingredientDetails']];
    if(!mutateMetadata('Add food photos',()=>{
      const data=captureData(book),target=photoDestination(scope,true);
      for(const {photo,name}of prepared){
        data.photos.push({id:photo.id,name,date:scope.date,mime:photo.mime,bytes:photo.bytes,digest:photo.digest});target?.push(photo.id);
      }
    },paths,false,false,true))throw Error(error||'Photos could not be attached.');
    for(const {photo}of prepared)pendingPhotoBlobs.set(photo.id,photo);
    mealPanel?.refresh();
    busy=true;renderStatus();
    const deviceCopy=acquisition.source==='camera'&&acquisition.saveToGallery;
    const photoStatus='Saved locally - photos added.'+(deviceCopy?' Use the prepared camera download to save a separate device copy; browser saving is not confirmed.':'');
    if(deviceCopy)dialog('Save camera photo to device','<p>These captured originals are available in memory. Local saving is not required for this separate download; browser saving and appearance in the Photos app are not confirmed.</p><div class="button-row" data-camera-downloads></div>',surface=>{
      for(const {photo,name}of prepared){
        const button=document.createElement('button');button.type='button';button.textContent='Download '+name;
        button.onclick=()=>{try{download(name,photo.blob,photo.mime);}catch(cause){flash(cause);}};
        surface.querySelector('[data-camera-downloads]')!.append(button);
      }
    });
    try{
      await saveCaptureDurably('Add food photos');
      status=photoStatus;
    }finally{busy=false;renderStatus();mealPanel?.refresh();}
    const capturedBook=book.id,capturedGeneration=generation;
    void privatePhotos.uploadAdded(prepared.map(({photo})=>photo.id)).then(message=>{
      if(book.id===capturedBook&&generation===capturedGeneration&&savedGeneration>=capturedGeneration&&!busy){status=photoStatus+' '+message;renderStatus();}
    }).catch(flash);
  },
  attach:async(ids,scope,move)=>{
    checkPhotoScope(scope);
    const unique=[...new Set(ids)];
    if(!unique.length||unique.some(id=>!book.foodCapture?.photos.some(photo=>photo.id===id)))throw Error('A selected photo is no longer in this gallery.');
    if(!mutateMetadata(move?'Organize food photos':'Link gallery photos',()=>{
      const data=captureData(book);
      if(move){
        for(const food of data.foods)food.photos=food.photos.filter(id=>!unique.includes(id));
        for(const details of Object.values(data.ingredientDetails))details.photos=details.photos.filter(id=>!unique.includes(id));
        for(const photo of data.photos)if(unique.includes(photo.id))photo.date=scope.date;
      }
      const target=photoDestination(scope,true);for(const id of unique)if(target&&!target.includes(id))target.push(id);
    },[['foodCapture','foods'],['foodCapture','ingredientDetails'],['foodCapture','photos']],false,false,true))throw Error(error||'Photo links could not be changed.');
    await saveCaptureDurably('Save photo organization');mealPanel?.refresh();
  },
  remove:ids=>{
    const selected=[...new Set(ids)],bookId=book.id;
    dialog('Remove selected photos?',`<p>Remove ${selected.length} photos from this gallery and their food links? Originals remain in local recovery storage for Undo and independent backups. This does not delete any private gallery copies.</p><button type="button" class="danger" data-remove-photos>Remove photos</button>`,surface=>{
      surface.querySelector<HTMLButtonElement>('[data-remove-photos]')!.onclick=()=>{
        if(book.id!==bookId){flash('The workbook changed. Reopen the current photo gallery.');return;}
        if(mutateMetadata('Remove food photos',()=>{
          const data=captureData(book);data.photos=data.photos.filter(photo=>!selected.includes(photo.id));
          for(const food of data.foods)food.photos=food.photos.filter(id=>!selected.includes(id));
          for(const details of Object.values(data.ingredientDetails))details.photos=details.photos.filter(id=>!selected.includes(id));
        },[['foodCapture','photos'],['foodCapture','foods'],['foodCapture','ingredientDetails']],false,false,true)){surface.close();mealPanel?.refresh();}
      };
    });
  }
});
function checkPhotoScope(scope:PhotoScope):void{
  if(scope.book!==book.id)throw Error('The workbook changed while choosing photos. Reopen the correct food before importing.');
  if(!Number.isSafeInteger(scope.date))throw Error('Choose a valid photo date.');
  photoDestination(scope,false);
}
function photoDestination(scope:PhotoScope,create:boolean):string[]|undefined{
  const target=scope.target;if(!target)return;
  if(target.kind==='draft'){
    const food=book.foodCapture?.foods.find(food=>food.id===target.id);
    if(!food||food.date!==scope.date)throw Error('This Draft food was removed or moved to another day. Reopen it before attaching photos.');
    return food.photos;
  }
  const table=allTables(book).find(table=>table.id===target.identity.table);
  if(!table?.rows.includes(target.identity.row))throw Error('This Ingredient was removed. Reopen the current Ingredient before attaching photos.');
  const key=ingredientKey(target.identity),details=book.foodCapture?.ingredientDetails[key];
  if(details)return details.photos;
  if(create)return(captureData(book).ingredientDetails[key]={notes:'',photos:[]}).photos;
}
const nutritionPromptPaths=(flow:NutritionFlow):Patch['path'][]=>['prompt','promptIssue','sourceChanges'].map(field=>nutritionFlowPath(flow,'builder',field));
function checkNewNutritionFood(days?:number[],flow:NutritionFlow='master'):boolean{
  if(flow==='ingredients'&&days){flash('Ingredient nutrition does not use logging dates.');return false;}
  if(!prepareNutritionBatch(flow))return false;
  const context=createFoodCaptureContext(book,engine);
  const ok=mutateMetadata('Check new nutrition food',()=>{
    const batch=nutritionFlow(book,flow)!.builder!;
    if(days){batch.days=[...new Set(days)];if(days.length>1)batch.multiDay=true;}
    batch.sourceChanges=[...changedNutritionSnapshots(book,batch,context),...changedLinkedNutritionIntents(book,batch)];appendNewFood(book,batch,context);refreshNutritionPrompt(batch);
  },['items','linkedIntents','days','multiDay'].map(field=>nutritionFlowPath(flow,'builder',field)).concat(nutritionPromptPaths(flow)),false,false,true);
  if(ok)mealPanel?.refresh();return ok;
}
async function generateCurrentNutritionPrompt(flow:NutritionFlow='master',session=captureNutritionSession(),options?:{master?:NutritionTarget}):Promise<void>{
  assertNutritionSession(session);
  if(busy||nutritionApplying)throw Error('Wait for the current save or sync to finish.');
  if(mealPanel?.prepareToLeave()===false)throw Error('Finish the active text composition before generating.');
  if(!prepareNutritionBatch(flow))throw Error(error||'The nutrition batch could not be prepared.');
  const master=options?.master?{...options.master}:undefined;
  const current=sheet(),mealTargets=flow==='meals'?nutritionMealDestinations(book,allTables(book).filter(table=>table.sheet===current.id).map(table=>({sheet:table.sheet,table:table.id}))):[],meals=mealTargets.length===1?{sheet:mealTargets[0].sheet,table:mealTargets[0].table}:undefined;
  const batch=nutritionFlow(book,flow)!.builder!,changes=batch.promptMode==='photo'?[]:[...changedNutritionSnapshots(book,batch,engine),...changedLinkedNutritionIntents(book,batch)];
  const generate=async()=>{
    assertNutritionSession(session);
    if(busy||nutritionApplying)throw Error('Wait for the current save or sync to finish.');
    if(mealPanel?.prepareToLeave()===false)throw Error('Finish the active text composition before generating.');
    const panel=mealPanel,wasInert=panel?.element.inert??false;
    const source=book,sourceGeneration=generation,sourceDisplayVersion=displayedVersion,sourceNutritionVersion=nutritionSourceVersion,currentYear=new Date().getFullYear();
    nutritionApplying=true;busy=true;renderStatus();
    if(panel)panel.element.inert=true;
    try{
      const prepared=await prepareNutritionRequest(source,flow,{currentYear,master,meals});
      assertNutritionSession(session);
      if(book!==source||generation!==sourceGeneration||displayedVersion!==sourceDisplayVersion||nutritionSourceVersion!==sourceNutritionVersion)throw Error('The nutrition source changed during preparation. Generate the current inputs again.');
      const next=nutritionFlow({...source,foodCapture:prepared.foodCapture},flow);
      if(!next?.builder||next.builder!==prepared.batch||next.builderRequest!==prepared.batch.id||!next.converter||!next.requestHistory)throw Error('The prepared nutrition request is incomplete. Nothing was accepted.');
      if(requiresRestaurantContextUpgrade(source,prepared.batch)){
        const confirmed=await new Promise<boolean>(resolve=>dialog('Use restaurant context?',`<p>Restaurant headings will be saved as context for their foods, not as food requests. Update Fnt on every device before continuing: older clients cannot open or sync these captured restaurant contexts. Existing requests and their IDs are retained.</p><div class="button-row"><button type="button" data-cancel>Cancel</button><button type="button" class="primary" data-use>Use restaurant context</button></div>`,dialog=>{
          dialog.addEventListener('close',()=>resolve(false),{once:true});
          dialog.querySelector<HTMLButtonElement>('[data-cancel]')!.onclick=()=>dialog.close();
          dialog.querySelector<HTMLButtonElement>('[data-use]')!.onclick=()=>{if(checkNutritionSession(session)){resolve(true);dialog.close();}};
        }));
        if(!confirmed)return;
        assertNutritionSession(session);
        if(book!==source||generation!==sourceGeneration||displayedVersion!==sourceDisplayVersion||nutritionSourceVersion!==sourceNutritionVersion)throw Error('The nutrition source changed during compatibility confirmation. Generate the current inputs again.');
      }
      prepared.batch.sourceChanges=changes;
      busy=false;
      const generated=mutateMetadata('Generate nutrition prompt',()=>{
        if(prepared.foodCapture.schema>captureData(book).schema)captureData(book).schema=prepared.foodCapture.schema;
        Object.assign(ensureNutritionFlow(book,flow),{builder:next.builder,builderRequest:next.builderRequest,converter:next.converter,requestHistory:next.requestHistory});
      },[['foodCapture','schema'],...['builder','builderRequest','converter','requestHistory'].map(field=>nutritionFlowPath(flow,field))],false,false,true);
      busy=true;
      if(!generated)throw Error(error||'The nutrition request could not be staged.');
      const committed=book,committedBatch=nutritionFlow(book,flow)?.builder;
      await saveCaptureDurably('Generate nutrition prompt',session);
      if(book!==committed||nutritionFlow(book,flow)?.builder!==committedBatch)throw Error('The nutrition request changed while saving. Reopen the current batch before continuing.');
    }finally{if(panel)panel.element.inert=wasInert;nutritionApplying=false;busy=false;renderStatus();mealPanel?.refresh();}
  };
  if(!changes.length){await generate();return;}
  const revision=book.revision;
  const confirmed=await new Promise<boolean>(resolve=>dialog('Captured sources changed',`<p>${changes.length} saved requests differ from their current source, or their source was removed. Names and original descriptions in this batch have not been overwritten.</p><p>Use the captured requests, or cancel and explicitly Reset batch to start from current source data.</p><div class="button-row"><button type="button" data-cancel>Cancel</button><button type="button" class="primary" data-use>Use captured requests</button></div>`,dialog=>{
    dialog.addEventListener('close',()=>resolve(false),{once:true});
    dialog.querySelector<HTMLButtonElement>('[data-cancel]')!.onclick=()=>dialog.close();
    dialog.querySelector<HTMLButtonElement>('[data-use]')!.onclick=()=>{if(!checkNutritionSession(session))return;if(book.revision!==revision){flash('The batch changed. Close this review and generate again.');return;}resolve(true);dialog.close();};
  }));
  if(confirmed)await generate();
}
function previewNameVersion(version:NameVersion,flow:NutritionFlow='master',session=captureNutritionSession()):void{
  if(!checkNutritionSession(session))return;
  const batch=nutritionFlow(book,flow)?.builder;if(!batch){flash('Open a nutrition batch first.');return;}
  try{restoreNameVersion(clone(batch),version);}catch(error){flash(error);return;}
  const revision=book.revision,byId=new Map(batch.items.map(item=>[item.id,item]));
  dialog('Restore dish names?',`<p>${esc(version.time)} · Batch ${esc(version.batch)}. Only reviewed names and restaurants change; original descriptions and Item IDs remain intact.</p><div class="table-scroll"><table><thead><tr><th>Item</th><th>Current name</th><th>Saved name</th><th>Current restaurant</th><th>Saved restaurant</th></tr></thead><tbody>${version.names.map(name=>`<tr><th>${esc(name.id)}</th><td>${esc(byId.get(name.id)!.name)}</td><td>${esc(name.name)}</td><td>${esc(byId.get(name.id)!.restaurant)}</td><td>${esc(name.restaurant)}</td></tr>`).join('')}</tbody></table></div><div class="button-row"><button type="button" data-cancel>Cancel</button><button type="button" class="primary" data-restore>Restore names</button></div>`,dialog=>{
    dialog.querySelector<HTMLButtonElement>('[data-cancel]')!.onclick=()=>dialog.close();
    dialog.querySelector<HTMLButtonElement>('[data-restore]')!.onclick=()=>{
      if(!checkNutritionSession(session))return;
      if(book.revision!==revision){flash('The batch changed. Reopen this preview before restoring.');return;}
      const paths:Patch['path'][]=batch.items.flatMap((_,index)=>[nutritionFlowPath(flow,'builder','items',index,'name'),nutritionFlowPath(flow,'builder','items',index,'restaurant'),nutritionFlowPath(flow,'builder','items',index,'nameLineIds')]);
      if(mutateMetadata('Restore reviewed dish names',()=>{const current=nutritionFlow(book,flow)!.builder!;saveNameVersion(captureData(book),current);restoreNameVersion(current,version);},[['foodCapture','nameVersions'],...paths,...nutritionPromptPaths(flow)],false,false,true)){dialog.close();mealPanel?.refresh();}
    };
  });
}
async function saveNutritionNameVersion(flow:NutritionFlow='master',session=captureNutritionSession()):Promise<void>{
  assertNutritionSession(session);
  const batch=nutritionFlow(book,flow)?.builder;
  if(!batch)throw Error('Open a nutrition batch first.');
  if(!mutateMetadata('Save dish name version',()=>{saveNameVersion(captureData(book),batch);},[['foodCapture','nameVersions']],false,false,true))throw Error(error||'The dish name version could not be staged.');
  await saveCaptureDurably('Save dish name version',session);
}
async function saveModifiedNutritionNames(flow:NutritionFlow='master',session=captureNutritionSession()):Promise<void>{
  assertNutritionSession(session);
  if(busy||nutritionApplying)throw Error('Wait for the current save or sync to finish.');
  if(mealPanel?.prepareToLeave()===false)throw Error('Finish the active text composition before saving names.');
  const intendedSource=book,intendedBatch=nutritionFlow(book,flow)?.builder;
  if(!intendedBatch)throw Error('Open a nutrition batch first.');
  const intendedSnapshot=JSON.stringify(intendedBatch);
  nutritionApplying=true;busy=true;renderStatus();
  try{
    await saveCaptureDurably('Save reviewed names before applying',session);
    if(book!==intendedSource||nutritionFlow(book,flow)?.builder!==intendedBatch||JSON.stringify(intendedBatch)!==intendedSnapshot)throw Error('The nutrition batch changed while saving. Review its names before retrying.');
    const prepared=prepareNutritionNameSave(book,flow);
    validateBook(prepared.book);
    if(prepared.changedItems.length){
      busy=false;
      const applied=mutate('Save modified names',()=>{
        assertNutritionSession(session);
        assertNutritionNameSaveSource(book,prepared);
        book=prepared.book;
      });
      busy=true;
      if(!applied)throw Error(error||'The modified names could not be applied. No partial result was accepted.');
    }
    const committed=book,committedBatch=nutritionFlow(book,flow)?.builder;
    await saveCaptureDurably('Save modified names',session);
    if(book!==committed||nutritionFlow(book,flow)?.builder!==committedBatch)throw Error('The nutrition source changed while saving. Reopen the current batch before continuing.');
    if(prepared.pendingItems.length)flash('Names for new items are saved in this request and will be written when those items are added.');
  }finally{nutritionApplying=false;busy=false;renderStatus();mealPanel?.refresh();}
}
function nutritionNameVersions(flow:NutritionFlow='master',session=captureNutritionSession()):void{
  if(!checkNutritionSession(session))return;
  const data=book.foodCapture,batch=nutritionFlow(book,flow)?.builder;if(!data||!batch){flash('Open a nutrition batch first.');return;}
  const versions=data.nameVersions.filter(version=>version.batch===batch.id).slice().reverse();
  dialog('Dish name versions',`<p>Name edits are autosaved. A dated version is captured before entering Review names and before restoring names.</p><div data-versions></div><button type="button" data-save>Save current names as a version</button>`,dialog=>{
    const list=dialog.querySelector<HTMLElement>('[data-versions]')!;
    if(!versions.length)list.textContent='No saved versions for this batch yet.';
    for(const version of versions){
      const button=document.createElement('button');button.type='button';button.textContent=version.time;button.onclick=()=>previewNameVersion(version,flow,session);list.append(button);
    }
    const save=dialog.querySelector<HTMLButtonElement>('[data-save]')!;
    save.onclick=()=>{save.disabled=true;void saveNutritionNameVersion(flow,session).then(()=>{if(dialog.open&&checkNutritionSession(session)){dialog.close();nutritionNameVersions(flow,session);}}).catch(flash).finally(()=>{save.disabled=false;});};
  });
}
function reviewNutritionChanges():void{
  const reviews=book.foodCapture?.nutritionConflicts??[];if(!reviews.length){flash('No nutrition changes need review.');return;}
  const revision=book.revision,reviewBook=book;
  const rows=nutritionReviewRows(book,engine);
  dialog('Review nutrition changes',`<p>Ingredient, quantity or calculation dependencies changed. Keep each manual value, or resume live recalculation. Closing keeps these choices pending; no manual values have been replaced.</p><div class="button-row"><button type="button" data-all="manual">Keep all manual</button><button type="button" data-all="calculated">Use all recalculated</button></div><div class="table-scroll"><table><thead><tr><th>Food / nutrient</th><th>Manual</th><th>Recalculated</th></tr></thead><tbody>${rows.map((row,index)=>`<tr><th>${esc(row.name)} (${row.kind==='logged'?'Logged':'Draft'}) / ${row.field}</th><td><label class="inline"><input type="radio" name="review-${index}" value="manual" checked>${esc(row.manual)}</label></td><td><label class="inline"><input type="radio" name="review-${index}" value="calculated" ${numberValue(row.calculated)===undefined?'disabled':''}>${esc(row.calculated?.trim()||'Unavailable')}</label></td></tr>`).join('')}</tbody></table></div><button type="button" class="primary" data-apply ${rows.length?'':'disabled'}>Apply choices</button>`,dialog=>{
    for(const button of dialog.querySelectorAll<HTMLButtonElement>('[data-all]'))button.onclick=()=>{for(const input of dialog.querySelectorAll<HTMLInputElement>(`input[value="${button.dataset.all}"]:not(:disabled)`))input.checked=true;};
    dialog.querySelector<HTMLButtonElement>('[data-apply]')!.onclick=()=>{
      if(book!==reviewBook||book.revision!==revision){flash('Food or Ingredient values changed. Close and reopen this review before applying choices.');return;}
      const decisions=rows.map((row,index)=>({row,calculated:dialog.querySelector<HTMLInputElement>(`input[name="review-${index}"]:checked`)!.value==='calculated'}));
      if(mutate('Review Ingredient recalculation',()=>resolveNutritionReview(book,decisions))){dialog.close();mealPanel?.refresh();}
    };
  });
}
function applyIngredientDraft(identity:IngredientIdentity,values:FoodValues&{type?:string},base:FoodValues&{type?:string}):boolean{
  const source=ingredientRecord(book,identity,engine),key=ingredientKey(identity),current={...source.values,raw:source.values.raw??''};
  const conflicts=Object.keys(values).filter(field=>Object.hasOwn(base,field)&&base[field as keyof typeof base]!==current[field as keyof typeof current]&&values[field as keyof typeof values]!==current[field as keyof typeof current]);
  const apply=(fields:typeof values)=>{
    const ok=mutate('Edit Ingredient',()=>{
      const edits=captureData(book).ingredientEdits,edit=edits[key];
      writeIngredientValues(book,identity,fields,undefined,fields.type!==undefined?edit?.typeBinding:undefined);
      if(edit){for(const field of Object.keys(values) as (keyof typeof values)[]){delete edit.values[field];delete edit.base[field];}if(Object.hasOwn(values,'type'))delete edit.typeBinding;if(!Object.keys(edit.values).length)delete edits[key];}
    });
    if(ok)mealPanel?.refresh();return ok;
  };
  if(!conflicts.length)return apply(values);
  const revision=book.revision;
  dialog('Ingredient source changed',`<p>These fields changed in the source table after this draft was started. Choose which source to keep.</p><div class="button-row"><button type="button" data-all="current">Use all current</button><button type="button" data-all="draft">Use all draft edits</button></div><div class="table-scroll"><table><thead><tr><th>Field</th><th>Current source</th><th>Draft edit</th></tr></thead><tbody>${conflicts.map(field=>`<tr><th>${esc(field)}</th><td><label class="inline"><input type="radio" name="source-${field}" value="current" checked>${esc(current[field as keyof typeof current])}</label></td><td><label class="inline"><input type="radio" name="source-${field}" value="draft">${esc(values[field as keyof typeof values])}</label></td></tr>`).join('')}</tbody></table></div><button type="button" class="primary" data-apply>Apply choices</button>`,dialog=>{
    for(const button of dialog.querySelectorAll<HTMLButtonElement>('[data-all]'))button.onclick=()=>{for(const input of dialog.querySelectorAll<HTMLInputElement>(`input[value="${button.dataset.all}"]`))input.checked=true;};
    dialog.querySelector<HTMLButtonElement>('[data-apply]')!.onclick=()=>{
      if(book.revision!==revision){flash('The source changed again. Close and reopen the review.');return;}
      const chosen={...values};for(const field of conflicts)if(dialog.querySelector<HTMLInputElement>(`input[name="source-${field}"]:checked`)!.value==='current')delete chosen[field as keyof typeof chosen];
      dialog.close();apply(chosen);
    };
  });
  return false;
}
function autoApplyIngredientValue(identity:IngredientIdentity,field:keyof (FoodValues&{type?:string}),value:string,binding?:NonNullable<Cell['binding']>):boolean{
  const key=ingredientKey(identity),edit=book.foodCapture?.ingredientEdits[key];
  if(edit&&Object.hasOwn(edit.values,field))return applyIngredientDraft(identity,{[field]:value},Object.hasOwn(edit.base,field)?{[field]:edit.base[field]}:{});
  const context=createFoodCaptureContext(book,engine),source=ingredientSource(context,identity),column=source.table.columns.find(column=>column.id===source.mapping.fields[field]);
  if(!column)throw Error(`Restore the Ingredients ${field} field before editing it.`);
  assertMealDetailTarget(book,source.sheet,identity.row,column.column,field);
  const paths:Patch['path'][]=field==='notes'?[['foodCapture','ingredientDetails',key,...(book.foodCapture?.ingredientDetails[key]?['notes']:[])]]:[];
  if(!mutateCell(source.sheet,identity.row,column.column,()=>writeIngredientValues(book,identity,{[field]:value},context,binding,false),true,paths))throw Error(error||'The Ingredient change was not applied.');
  return true;
}
function linkDraftIngredient(id:string,ingredient:IngredientIdentity|undefined):boolean{
  if(ingredient&&!prepareCaptureIngredients())return false;
  const index=book.foodCapture?.foods.findIndex(food=>food.id===id)??-1,food=book.foodCapture?.foods[index];
  if(index<0||!food){flash('This draft food no longer exists.');return false;}
  const path:Patch['path']=['foodCapture','foods',index];
  if(!ingredient){
    const values=scaledDraft(book,food,engine).values;
    const ok=mutateMetadata('Unlink draft Ingredient',()=>{food.values={...values};delete food.ingredient;},[[...path,'ingredient'],[...path,'values']],false,false);
    if(ok)mealPanel?.refresh();return ok;
  }
  const preview=clone(food);preview.ingredient=ingredient;
  for(const field of nutrients)delete preview.values[field];
  const resolved=scaledDraft(book,preview,engine),conflicts=nutrients.filter(field=>food.values[field]?.trim()&&resolved.values[field]!==undefined&&food.values[field]!==resolved.values[field]);
  const apply=(recalculate:readonly string[])=>{
    const current=book.foodCapture?.foods.find(item=>item.id===id);
    if(current!==food){flash('The draft food changed while choosing its Ingredient. Choose it again.');return false;}
    const ok=mutateMetadata('Link draft Ingredient',()=>{food.ingredient=ingredient;for(const field of nutrients)if(recalculate.includes(field))delete food.values[field];},[[...path,'ingredient'],[...path,'values']],false,false);
    if(ok)mealPanel?.refresh();return ok;
  };
  if(!conflicts.length)return apply([]);
  dialog('Review nutrition changes',`<p>Choose which value to use for each manually entered nutrient. Quantities remain independent of the Ingredient reference serving.</p><div class="button-row"><button type="button" data-all="manual">Keep all manual</button><button type="button" data-all="calculated">Use all recalculated</button></div><div class="table-scroll"><table><thead><tr><th>Field</th><th>Manual</th><th>Recalculated</th></tr></thead><tbody>${conflicts.map(field=>`<tr><th>${esc(field)}</th><td><label class="inline"><input type="radio" name="${field}" value="manual">${esc(food.values[field])}</label></td><td><label class="inline"><input type="radio" name="${field}" value="calculated" checked>${esc(resolved.values[field])}</label></td></tr>`).join('')}</tbody></table></div><div class="button-row"><button type="button" data-cancel>Cancel</button><button type="button" class="primary" data-apply>Apply choices</button></div>`,dialog=>{
    for(const button of dialog.querySelectorAll<HTMLButtonElement>('[data-all]'))button.onclick=()=>{for(const input of dialog.querySelectorAll<HTMLInputElement>(`input[value="${button.dataset.all}"]`))input.checked=true;};
    dialog.querySelector<HTMLButtonElement>('[data-cancel]')!.onclick=()=>dialog.close();
    dialog.querySelector<HTMLButtonElement>('[data-apply]')!.onclick=()=>{if(apply(conflicts.filter(field=>dialog.querySelector<HTMLInputElement>(`input[name="${field}"]:checked`)!.value==='calculated')))dialog.close();};
  });
  return false;
}
function nutritionEntryFlow():NutritionFlow{
  if(isMealsSheet(sheet()))return'meals';
  return(mealPanel&&mealSheet===sheet().id?mealPanel.tableMode:isIngredientsSheet(sheet()))?'ingredients':'master';
}
function chooseNutritionWorkflow(flow:NutritionFlow,workflow:'builder'|'converter'):boolean{
  const batch=nutritionFlow(book,flow)!.builder!;
  return(batch.workflow??'builder')===workflow||mutateMetadata('Choose nutrition workflow',()=>{batch.workflow=workflow;},[nutritionFlowPath(flow,'builder','workflow')],false,false,true);
}
function openNutritionWorkflow(workflow:'builder'|'converter'='builder',mealsConfirmed=false):void{
  try{
    if(mealPanel?.prepareToLeave()===false)return;
    const flow=nutritionEntryFlow();
    if(flow==='meals'&&(book.foodCapture?.schema??1)<5&&!mealsConfirmed){
      const session=captureNutritionSession(),sourceSheet=sheet().id;
      confirmAction('Use Meals nutrition?','Update Fnt on every device before continuing. Older clients will refuse to open or sync this workbook while its Meals nutrition compatibility version is retained. Meals inputs and reviews stay separate from Master and Ingredients.',()=>{
        if(!checkNutritionSession(session))return;
        if(sheet().id!==sourceSheet){flash('Return to the original Meals sheet before opening this workflow.');return;}
        openNutritionWorkflow(workflow,true);
      });return;
    }
    if(!commitDraft()||mealPanel?.commit()===false||!prepareNutritionBatch(flow))return;
    if(flow==='meals'&&nutritionFlow(book,flow)!.builder!.reviewNames&&!mutateMetadata('Leave Meals dish-name review',()=>{nutritionFlow(book,flow)!.builder!.reviewNames=false;},[nutritionFlowPath(flow,'builder','reviewNames')],false,false,true))return;
    if(flow==='meals'&&workflow==='builder'&&selectionMode()!=='columns'){
      const current=sheet(),targets=nutritionMealDestinations(book,allTables(book).filter(table=>table.sheet===current.id).map(table=>({sheet:table.sheet,table:table.id})));
      const target=targets.length===1?targets[0]:targets.find(target=>target.table===scopedSelectionTable()?.id);
      if(target){
        const table=allTables(book).find(table=>table.id===target.table)!,available=new Set(table.rows);
        const rows=selectedAxisIndices('row').map(index=>current.rows[index]?.id).filter((row):row is string=>!!row&&available.has(row));
        if(rows.length&&!mutateMetadata('Select Meals nutrition ingredients',()=>{appendSelectedNutritionMeals(book,nutritionFlow(book,'meals')!.builder!,{sheet:current.id,table:target.table,rows},engine);},[nutritionFlowPath('meals','builder','items'),nutritionFlowPath('meals','builder','selectOpen'),['foodCapture','schema']],false,false,true))return;
      }
    }
    if(!chooseNutritionWorkflow(flow,workflow))return;
    const tableMode=isIngredientsSheet(sheet());
    if(mealPanel&&(mealSheet!==sheet().id||mealPanel.tableMode!==tableMode)&&!closeMealLog())return;
    if(!mealPanel)openMealLog(tableMode?'table':'nutrition',undefined,flow);
    mealPanel?.showTab('nutrition');mealPanel?.refresh();
  }catch(error){flash(error);}
}
function openMealLog(tab:MealLogTab='formal',restored?:NonNullable<TextHistoryTarget['meal']>&{row:string},initialNutritionFlow:NutritionFlow=nutritionEntryFlow()):void{
  if(cookingPanel&&!closeCooking())return;
  if(mealPanel&&mealSheet!==sheet().id&&!closeMealLog())return;
  if(mealPanel&&mealPanel.tableMode!==(tab==='table')&&!closeMealLog())return;
  if(mealPanel){if(restored)return;if(mealPanel.tab===tab)closeMealLog();else mealPanel.showTab(tab);return;}
  if(!commitDraft())return;
  try{
    if(tab==='nutrition'&&!prepareNutritionBatch(initialNutritionFlow))return;
    const s=sheet();mealSheet=s.id;
    if(tab==='table'&&!prepareCaptureIngredients())return;
    let prepared=false,initialField:MealLogInputField|undefined,initialRow:string|undefined;
    const restoreFormal=(day:string,row:string,field:Exclude<MealLogInputField,'raw'>)=>{
      const current=sheet(),context=mealLogContext(book,current,engine),column=field==='dayWeight'?masterLogging(book,current).label:context.fields.get(field==='dayExercise'?'notes':field);
      if(!column)throw Error('The saved Meal log field was removed.');
      assertMealLogTextTarget(book,current,row,column.column,field,day);
      mealDay=day;prepared=true;
    };
    const prepareFormal=():boolean=>{
      if(prepared)return true;
      if(restored){restoreFormal(restored.day,restored.row,restored.field);initialField=restored.field;initialRow=restored.row;return true;}
      const context=mealLogContext(book,s,engine),row=s.rows[selected.r]?.id;
      let block:typeof context.blocks[number]|undefined=(mealSelected?context.blocks.find(block=>block.rows.includes(row)):undefined)??[...context.blocks].sort((a,b)=>(b.date??-1)-(a.date??-1))[0];
      if(!block){chooseMealDay(localToday());block=mealLogContext(book,s,engine).blocks.find(block=>block.header===mealDay);}
      if(!block)return false;
      mealDay=block.header;
      initialField=mealSelected&&row===block.header?context.fields.get('notes')?.column===s.columns[selected.c]?.id?'dayExercise':'dayWeight':mealSelected?[...context.fields].find(([,field])=>field.column===s.columns[selected.c]?.id)?.[0]:undefined;
      initialRow=mealSelected&&block.rows.includes(row)?row:undefined;
      const config=mealLogConfig(book,s),collapsed=s.groups.filter(group=>group.axis==='row'&&group.collapsed&&block!.rows.some(row=>group.members.includes(row)));
      if(!mutateMetadata('Remember Meal log field identities',()=>{s.mealLog=config;for(const group of collapsed)group.collapsed=false;},[[...sheetPath(s),'mealLog'],...collapsed.map(group=>[...sheetPath(s),'groups',s.groups.indexOf(group),'collapsed'])],false,false))return false;
      prepared=true;selectMealField(block.header,'food');return true;
    };
    if(tab==='formal'&&!prepareFormal())return;
    const loggingTarget=()=>{
        const source=book.sheets.find(sheet=>sheet.id===s.id);
        if(!source)throw Error('The Draft source sheet was removed. Reopen Draft before adding food.');
        const configured=source.mealLog?.table??source.dayLogging?.table;
        const table=allTables(book).find(table=>configured?table.id===configured:table.sheet===source.id&&table.name.toLowerCase()==='master');
        return table?{sheet:table.sheet,table:table.id}:undefined;
    };
    const draftPanel=initialNutritionFlow==='meals'?undefined:mountDraftPanel({
      book:()=>book,engine:()=>engine,photos:photoUI,
      historyState:()=>({undo:!busy&&historyAvailable('undo'),redo:!busy&&historyAvailable('redo')}),
      loggingTarget,log:ids=>logDraftFoods(ids,loggingTarget),
      loggingEnabled:()=>!busy&&!incomingPublicationFailed&&!comparisonActive&&!privateCopyOpen,
      viewLogged:viewLoggedDraft,
      write:(label,paths,change)=>prepareFoodCapture()&&mutateMetadata(label,change,paths,false,false,true),
      addIngredient:id=>{
        const food=book.foodCapture?.foods.find(food=>food.id===id);if(!food){flash('This draft food no longer exists.');return false;}
        const expected=JSON.stringify(food),restaurant=restaurantName(book,food),expectedBook=book;
        reviewIngredientPromotion(dialog,food.values,food.restaurant&&restaurant!==homeCookedRestaurant?restaurant:'',reference=>{
          const current=book.foodCapture?.foods.find(food=>food.id===id);
          if(book!==expectedBook||!current||JSON.stringify(current)!==expected||restaurantName(book,current)!==restaurant)
            throw Error('This draft changed. Cancel and add it as ingredient again to review the current values.');
          const ok=mutate('Add draft food to Ingredients',()=>{addDraftIngredient(book,current,engine,reference);});
          if(ok){draftPanel?.refresh();mealPanel?.refresh();}return ok;
        });return false;
      },
      linkIngredient:linkDraftIngredient,dialog,error:flash,loggingError:reportDraftLoggingError
    });
    const ingredientActions:NonNullable<IngredientsPanelHost['table']>={
      add:after=>{let added:IngredientIdentity|undefined;if(mutate('Create Ingredient',()=>{added=addIngredientTableRow(book,after);}))return added;},
      move:(identity,direction)=>mutate('Move Ingredient',()=>moveIngredientTableRow(book,identity,direction)),
      remove:identity=>mutate('Delete Ingredient',()=>deleteIngredientTableRow(book,identity)),
      dropdown:(identity,anchor)=>{
        const record=ingredientRecord(book,identity,engine),field=record.table.columns.find(column=>column.id===record.mapping.fields.type);
        if(!field){flash('Restore the Ingredient Type field before choosing its dropdown.');return;}
        openCellDropdown(anchor,true,undefined,{sheet:record.sheet,row:identity.row,column:field.column,manual:()=>anchor.closest('.meal-log-input')?.querySelector<HTMLInputElement>('input')?.focus(),chosen:()=>mealPanel?.refresh(),
          restoreFocus:()=>mealPanel?.element.querySelector<HTMLButtonElement>(`[data-capture-view="table"] [data-row="${identity.row}"] [data-ingredient-type]`)?.focus({preventScroll:true})});
      },
      history:name=>{void action(name);},historyState:()=>({undo:!busy&&historyAvailable('undo'),redo:!busy&&historyAvailable('redo')})
    };
    const ingredientsPanel=initialNutritionFlow==='meals'?undefined:mountIngredientsPanel({
      book:()=>book,engine:()=>engine,sourceVersion:()=>displayedVersion,photos:photoUI,
      write:(label,paths,change)=>prepareCaptureIngredients()&&mutateMetadata(label,change,paths,false,false,true),
      apply:applyIngredientDraft,autoApply:autoApplyIngredientValue,review:reviewNutritionChanges,error:flash,
      actions:{...ingredientActions,dropdown:(identity,anchor)=>{
        const record=ingredientRecord(book,identity,engine),field=record.table.columns.find(column=>column.id===record.mapping.fields.type);
        if(!field){flash('Restore the Ingredient Type field before choosing its dropdown.');return;}
        const focus=()=>mealPanel?.element.querySelector<HTMLButtonElement>(`[data-capture-view="ingredients"] [data-row="${identity.row}"] [data-ingredient-type]`)?.focus({preventScroll:true});
        openCellDropdown(anchor,true,undefined,{sheet:record.sheet,row:identity.row,column:field.column,manual:()=>anchor.closest('.meal-log-input')?.querySelector<HTMLInputElement>('input')?.focus(),
          select:choice=>{
            if(!ingredientsPanel)throw Error('Reopen the Ingredients panel before choosing its Type.');
            return ingredientsPanel.stageType(identity,choice.value,choice.binding);
          },chosen:()=>{mealPanel?.refresh();focus();},restoreFocus:focus});
      }},
      add:()=>askText('New Ingredient','',name=>{
        if(mutate('Create Ingredient',()=>{addDraftIngredient(book,{id:uid(),date:localToday(),mode:'single',values:{food:name},parts:[],photos:[]},engine);})){mealPanel?.refresh();}
      })
    });
    const tablePanel=tab==='table'?mountIngredientsPanel({
      book:()=>book,engine:()=>engine,sourceVersion:()=>displayedVersion,
      write:(label,paths,change)=>prepareCaptureIngredients()&&mutateMetadata(label,change,paths,false,false,true),
      apply:applyIngredientDraft,autoApply:autoApplyIngredientValue,review:reviewNutritionChanges,error:flash,add:()=>{},
      table:ingredientActions
    }):undefined;
    let activeNutritionFlow=initialNutritionFlow;
    const nutritionPanels=new Map<NutritionFlow,ReturnType<typeof mountNutritionPanel>>();
    const createNutritionPanel=(flow:NutritionFlow)=>{
      const session=captureNutritionSession();
      return mountNutritionPanel({
      flow,
      templates:nutritionTemplates(flow,session,()=>activeNutritionFlow===flow),
      attachmentTemplates:nutritionTemplates(flow,session,()=>activeNutritionFlow===flow,true),
      confirmPresetUpgrade:accept=>confirmAction('Use updated nutrition prompts?','Update Fnt on every device before syncing these prompt presets. Older clients will refuse to open or sync this workbook rather than misinterpret Photo requests. Switching back to Text keeps this compatibility requirement while Photo history is retained.',()=>{if(checkNutritionSession(session))accept();}),
      confirmAttachmentUpgrade:accept=>confirmAction('Use Attach photo prompts?','Update Fnt on every device before continuing. Older clients will refuse to open or sync this workbook while its Attach photo prompt settings or history are retained. This adds instructions only; attach any photos to Gemini yourself.',()=>{if(checkNutritionSession(session))accept();}),
      confirmMissingUpgrade:accept=>confirmAction('Generate a missing-item prompt?','Update Fnt on every device before continuing. Older clients will refuse to open or sync this workbook while missing-item prompt history is retained, rather than regenerate the full original batch. This generates only the selected missing items and does not import any rows.',()=>{if(checkNutritionSession(session))accept();}),
      showFlow:next=>{assertNutritionSession(session);if(!showNutritionFlow(next))throw Error('The missing-item prompt was saved. Finish the active text composition before opening its Get nutrition panel.');mealPanel?.refresh();},
      book:()=>book,engine:()=>engine,sourceVersion:()=>displayedVersion,
      converter:{flow,book:()=>book,state:()=>nutritionFlow(book,flow)?.converter,sourceVersion:()=>displayedVersion+nutritionSourceVersion,stage:next=>{try{stageNutritionReview(next,flow,session);}catch(cause){retainAcceptedNutritionError(next,flow,cause);throw cause;}},beginLoggedCorrection:(table,input)=>beginLoggedCorrection(table,input,flow,session),recover:(batch,review)=>recoverNutritionResponse(batch,review,flow,session),change:next=>saveNutritionReview(next,flow,session),apply:review=>applyNutritionReview(review,flow,session),receipts:()=>book.foodCapture?.nutritionReceipts??[],applyImport:review=>applyStandaloneNutrition(review,flow,session),imports:()=>book.foodCapture?.nutritionImports??[],appliedSaved:review=>nutritionAppliedSaved(review,flow),appliedInMemory:review=>nutritionAppliedInMemory(review,flow),memoryStorage:()=>store.connectionError instanceof MissingLocalDatabaseError?nutritionMemoryWarning:undefined,pendingApplyError:review=>stagedNutritionSave(review,flow)?.error,pendingSaveError:review=>acceptedNutritionMemory.get(stagedNutritionKey(review,flow))?.error,error:(cause,reportedInline)=>{
        if(reportedInline&&activeNutritionFlow===flow&&visibleConverterError(cause,flow)){
          const message=cause instanceof Error?cause.message:String(cause);
          if(lastFlashCause===cause&&error===message){error='';renderStatus();}else renderSaveStatus();
        }
        else flash(cause);
      }},
      write:(label,paths,change)=>checkNutritionSession(session)&&prepareNutritionBatch(flow)&&mutateMetadata(label,change,paths,false,false,true),
      days:days=>checkNutritionSession(session)&&checkNewNutritionFood(days,flow),checkNew:()=>{if(checkNutritionSession(session))checkNewNutritionFood(undefined,flow);},
      generate:(options?:{master?:NutritionTarget})=>generateCurrentNutritionPrompt(flow,session,options),
      flush:async()=>{
        const review=nutritionFlow(book,flow)?.converter,staged=stagedNutritionSave(review,flow);
        if(review&&acceptedNutritionMemory.has(stagedNutritionKey(review,flow))){
          try{
            const outcome=await saveConverterCapture('Save nutrition inputs',session);
            finishNutritionSave(review,flow,undefined,outcome);return;
          }catch(cause){retainAcceptedNutritionError(review,flow,cause);throw cause;}
        }
        if(!staged)return saveCaptureDurably('Save nutrition inputs',session);
        try{assertStagedNutritionTargets(staged);await saveCaptureDurably('Save nutrition inputs',session,true);assertStagedNutritionTargets(staged);}
        catch(cause){staged.error=cause;throw cause;}
        stagedNutritionSaves.delete(stagedNutritionKey(nutritionFlow(book,flow)!.converter!,flow));
      },
      reset:()=>{if(!checkNutritionSession(session)||mealPanel?.prepareToLeave()===false)return;const revision=book.revision;dialog('Reset nutrition batch?',`<p>This starts a new Batch ID from current sources and clears this batch's selections, raw Ingredient and dish inputs, reference settings and selected Master destination, reviewed names, generated prompt, tracked converter response and review choices. The independent New table review, existing name versions and all apply receipts are retained; names can only be restored to their matching batch. Undo remains available.</p><button type="button" class="danger" data-reset>Reset batch</button>`,dialog=>{
        dialog.querySelector<HTMLButtonElement>('[data-reset]')!.onclick=()=>{if(!checkNutritionSession(session)||mealPanel?.prepareToLeave()===false)return;if(book.revision!==revision){flash('The batch changed. Reopen this confirmation before resetting.');return;}if(mutateMetadata('Reset nutrition batch',()=>{const data=ensureNutritionFlow(book,flow),previous=data.builder!;saveNameVersion(captureData(book),previous);replaceNutritionRequest(book,newNutritionBatch(book,previous.days,data.promptTemplate??previous.template,engine,flow),flow);delete ensureNutritionFlow(book,flow).freeform;},[nutritionFlowPath(flow,'builder'),nutritionFlowPath(flow,'builderRequest'),nutritionFlowPath(flow,'converter'),nutritionFlowPath(flow,'requestHistory'),nutritionFlowPath(flow,'freeform'),['foodCapture','nameVersions']],false,false,true)){dialog.close();mealPanel?.refresh();}};
      });},
      back:()=>{if(checkNutritionSession(session))mealPanel?.showTab(mealPanel.nutritionOrigin);},close:()=>{if(checkNutritionSession(session))closeMealLog();},versions:()=>nutritionNameVersions(flow,session),saveNames:()=>saveModifiedNutritionNames(flow,session),
      exportNames:()=>{
        if(!checkNutritionSession(session))return;
        let version:NameVersion|undefined;
        if(mutateMetadata('Back up current dish names',()=>{const batch=nutritionFlow(book,flow)?.builder;if(!batch)throw Error('Open a nutrition batch first.');version=saveNameVersion(captureData(book),batch);},[['foodCapture','nameVersions']],false,false,true)&&version)download('fnt-nutrition-names-'+version.time.replace(/[:.]/g,'-')+'.json',encodeNameBackup(version));
      },
      importNames:async file=>{
        assertNutritionSession(session);
        if(file.size>10000000)throw Error('Name backup exceeds the supported 10 MB limit.');
        const sourceBook=book.id,batch=nutritionFlow(book,flow)?.builder?.id;
        const text=await file.text();
        assertNutritionSession(session);
        if(book.id!==sourceBook||nutritionFlow(book,flow)?.builder?.id!==batch)throw Error('The nutrition batch changed while reading the name backup. Reopen it before importing names.');
        previewNameVersion(parseNameBackup(text),flow,session);
      },error:flash
    });
    };
    const nutritionPanelFor=(flow:NutritionFlow)=>{
      let panel=nutritionPanels.get(flow);
      if(!panel){panel=createNutritionPanel(flow);nutritionPanels.set(flow,panel);}
      return panel;
    };
    const showNutritionFlow=(flow:NutritionFlow)=>{
      if(flow===activeNutritionFlow)return true;
      const previous=nutritionPanelFor(activeNutritionFlow);
      if(!previous.prepareToLeave())return false;
      const next=nutritionPanelFor(flow);
      previous.deactivate();
      previous.element.replaceWith(next.element);
      activeNutritionFlow=flow;
      return true;
    };
    const nutritionPanel={
      get element(){return nutritionPanelFor(activeNutritionFlow).element;},
      refresh:()=>nutritionPanelFor(activeNutritionFlow).refresh(),
      incomingEditor:(input:HTMLElement,preserve?:boolean)=>nutritionPanels.get(activeNutritionFlow)?.incomingEditor(input,preserve),
      prepareToLeave:()=>nutritionPanels.get(activeNutritionFlow)?.prepareToLeave()??true,
      dispose:()=>{for(const panel of nutritionPanels.values())panel.dispose();nutritionPanels.clear();}
    };
    mealPanel=mountMealLog({
      draft:draftPanel,ingredients:ingredientsPanel,table:tablePanel,nutrition:nutritionPanel,gallery:initialNutritionFlow==='meals'?undefined:photoUI.gallery(),dialog,
      revealIngredientSelection:target=>{
        if(!mealSelected||selectionKind!=='cells'||!isIngredientsSheet(sheet()))return;
        const source=sheet(),row=source.rows[selected.r]?.id,column=source.columns[selected.c]?.id,mapping=ingredientMapping(book);
        const table=allTables(book).find(table=>table.id===mapping.table&&table.sheet===source.id&&table.rows.includes(row));
        if(!table)return;
        const field=([...mealFields,'type'] as const).find(field=>table.columns.find(column=>column.id===mapping.fields[field])?.column===column);
        return(target==='table'?tablePanel:ingredientsPanel)?.revealSelection({table:table.id,row},field)??false;
      },
      canPaste:()=>mealFoodCopy?.book===book.id,
      copy:row=>{try{mealFoodCopy=copyMealFood(book,sheet(),row);mealPanel?.refresh();}catch(error){flash(error);}},
      paste:row=>{
        const copy=mealFoodCopy;if(!copy){flash('Copy a food before pasting.');return;}
        if(mutate('Paste logged food',()=>pasteMealFood(book,sheet(),row,copy))){
          mealManual.delete(row);mealCalculated.delete(row);mealPanel?.refresh();mealPanel?.reveal(row);
        }
      },
      restaurant:(row,element)=>{
        const table=mealLogTable(book,s),key=`${table.id}:${row}`,bookId=book.id;
        return mountRestaurantField({
          book:()=>book,engine:()=>engine,dialog,error:flash,changed:()=>mealPanel?.refresh(),
          write:(label,paths,change)=>{
            if(!prepareFoodCapture())return false;
            const details=book.foodCapture!.loggedDetails,scope:Patch['path']|undefined=!details?['foodCapture','loggedDetails']:!details[key]?['foodCapture','loggedDetails',key]:undefined;
            return mutateMetadata(label,()=>{
              const current=allTables(book).find(item=>item.id===table.id);
              if(book.id!==bookId||!current?.rows.includes(row))throw Error('This logged food changed. Reopen its restaurant field.');
              const details=captureData(book).loggedDetails??={};details[key]??={};change();
            },scope?[scope,...paths.filter(path=>path[1]!=='loggedDetails')]:paths,false,false,true);
          }
        },element,()=>book.foodCapture?.loggedDetails?.[key]??{},()=>['foodCapture','loggedDetails',key]);
      },
      restaurants:()=>showRestaurants({
        book:()=>book,engine:()=>engine,dialog,error:flash,changed:()=>mealPanel?.refresh(),
        write:(label,paths,change)=>prepareFoodCapture()&&mutateMetadata(label,change,paths,false,false,true)
      }),
      nutritionReview:{count:()=>book.foodCapture?.nutritionConflicts?.length??0,open:reviewNutritionChanges},
      view:()=>mealView(),pendingView:(row,page,pageSize)=>mealView(true,row,page,pageSize),
      read:(row,field,day)=>{
        const s=sheet(),context=mealLogContext(book,s,engine),column=context.fields.get(field);
        if(!column)throw Error('This Meal log field was removed. Restore it before reading.');
        assertMealLogTextTarget(book,s,row,column.column,field,day);
        return mealLogFieldText(s,row,field,context.fields,engine);
      },close:closeMealLog,today:()=>chooseMealDay(localToday()),
      leaveBlocked:flash,
      activateTab:(next,requestedWorkflow)=>{
        if(initialNutritionFlow==='meals'&&next!=='nutrition')return false;
        if(mealPanel?.tab==='nutrition'&&nutritionPanels.get(activeNutritionFlow)?.prepareToLeave()===false)return false;
        closeCellDropdown?.();
        const flow=nutritionEntryFlow();
        const ready=next==='formal'?prepareFormal():next==='ingredients'||next==='table'?prepareCaptureIngredients():next==='nutrition'?prepareNutritionBatch(flow):true;
        if(!ready)return false;
        if(mealPanel?.tab==='nutrition'&&next!=='nutrition')nutritionPanels.get(activeNutritionFlow)?.deactivate();
        if(next==='nutrition'){
          if(requestedWorkflow&&!chooseNutritionWorkflow(flow,requestedWorkflow))return false;
          if(!showNutritionFlow(flow))return false;
        }
        return true;
      },tabChanged:refreshMealLogToolbar,
      day:direction=>{const days=[...mealLogContext(book,sheet(),engine).blocks].sort((a,b)=>(a.date??Infinity)-(b.date??Infinity)),at=days.findIndex(block=>block.header===mealDay),next=days[at+direction];if(next){mealDay=next.header;selectMealField(next.header,'food',true);}},
      date:openMealCalendar,select:selectMealField,continueTextEdit:continueMealTextEdit,textEditCompleted:renderSaveStatus,
      prepareTextEdit:()=>{
        if(busy||awaitingMutationConfirmation){flash('Finish the current save or confirmation before editing Meal log.');return false;}
        if(mealPanel?.composing()){flash('Finish the active text composition before changing Meal log fields.');return false;}
        if(!commitDraft())return false;
        if(mealSheet!==sheetId||referenceId){flash('Reopen Meal log on its original sheet before editing this field.');return false;}
        return true;
      },
      restoreTextTarget:(day,row,field)=>{
        restoreFormal(day,row,field);
        selectMealField(row,field);
      },
      write:(row,field,text,change)=>{
        if(draft!==undefined){flash('Finish the active cell edit before editing Meal log.');return false;}
        const s=sheet(),context=field==='dayWeight'?undefined:mealLogContext(book,s,engine),column=field==='dayWeight'?masterLogging(book,s).label:context!.fields.get(field==='dayExercise'?'notes':field);
        if(field==='raw'&&!column){
          const ok=mutate('Edit logged Raw',()=>{
            if(!context!.blocks.some(block=>block.rows.slice(1).includes(row)))throw Error('This food no longer belongs to a day.');
            const config=mealLogConfig(book,s),created=ensureMealDetailColumn(book,s,context!.table,'raw',config.fields);
            assertMealDetailTarget(book,s,row,created.column,'raw');
            s.mealLog=config;setInput(book,s,row,created.column,text);
          });
          if(ok)mealPanel?.refresh();return ok;
        }
        if(!column){flash('This Meal log field was removed. Restore it before editing.');return false;}
        if(field==='dayWeight'&&row!==mealDay){flash('The selected logging day changed. Reopen its Weight field before editing.');return false;}
        if(field==='dayExercise'&&row!==mealDay){flash('The selected logging day changed. Reopen its Exercise field before editing.');return false;}
        const cell=getCell(s,row,column.column),value=cell.formula||cell.binding?scalar(engine.cell(s.id,row,column.column)):cell.value??null;
        let textCommit:MealTextCommit|undefined;
        try{textCommit=field!=='raw'&&change?captureMealTextCommit(row,column.column,field,change):undefined;}catch(error){flash(error);return false;}
        if(text===(field==='dayWeight'?(isFault(value)?value.error:quantityInputText(value,cell.fractionInput)):mealLogFieldText(s,row,field==='dayExercise'?'notes':field,context!.fields,engine))){
          try{if(textCommit){retainCellTextCommit(textCommit);rememberMealTextCommit(textCommit);}}catch(error){flash(error);return false;}
          return true;
        }
        const apply=()=>writeMealLogText(book,s,row,column.column,field,text,engine);
        const ok=mutateCell(s,row,column.column,textCommit?{apply,textCommit}:apply,field==='notes'||field==='dayExercise');
        if(textCommit)rememberMealTextCommit(textCommit);
        if(ok&&field!=='notes'&&field!=='dayExercise')mealPanel?.refresh();return ok;
      },
      dropdown:(row,field,anchor)=>{
        selectMealField(row,field);
        openCellDropdown(anchor,true,undefined,{row,column:mealLogContext(book,sheet(),engine).fields.get(field)!.column,
          manual:()=>{
            const s=sheet();let calculated:MealCalculationSnapshot=new Map();
            if(mutate('Use manual food input',()=>{
              if(field==='food')calculated=useManualMealFood(book,s,row,engine);
            })){if(field==='food'){mealManual.add(row);if(calculated.size)mealCalculated.set(row,calculated);mealPanel?.foodMode(row,true);}mealPanel?.refresh();mealPanel?.reveal(row,field,true);}
          },linked:()=>{
            if(field!=='food')return;
            restoreMealFoodCalculations(book,sheet(),row,mealCalculated.get(row)??new Map());
          },chosen:()=>{if(field==='food'){mealManual.delete(row);mealPanel?.foodMode(row,false);}mealPanel?.refresh();mealPanel?.reveal(row,field,true);},
          restoreFocus:()=>mealPanel?.element.querySelector<HTMLInputElement>(`[data-log-card="${row}"] [data-log-field="${field}"]`)?.focus({preventScroll:true})
        });
      },
      add:addMealFood,move:(row,direction)=>{
        const s=sheet(),table=mealLogContext(book,s,engine).table;
        if(mutateMetadata('Move logged food',()=>moveMealFood(book,s,row,direction,engine),[[...sheetPath(s),'rows'],[...sheetPath(s),'groups'],[...tablePath(table),'rows']],true)){
          mealPanel?.refresh();mealPanel?.reveal(row);
        }
      },
      remove:(row,day)=>{const originalDay=day??mealDay;mutate('Delete logged food',()=>{
        const s=sheet(),context=mealLogContext(book,s,engine);
        if(!context.blocks.find(block=>block.header===originalDay)?.rows.slice(1).includes(row))throw Error('This food no longer belongs to its original day.');
        if(allTables(book).some(table=>table.sheet===s.id&&table.id!==context.table.id&&[table.header,...table.rows].includes(row)))throw Error('This row also belongs to another table. Delete its table cells in the spreadsheet instead.');
        if(s.groups.some(group=>group.axis==='row'&&group.kind==='summary'&&group.members[0]===row))throw Error('Remove this nested food summary in the spreadsheet instead.');
        deleteRows(book,s,[row]);
      });},
      ingredient:row=>{
        try{
          const source=sheet(),reviewEngine=engine,values:Partial<Record<MealField,string>>={};
          if(reviewEngine.book!==book)throw Error('This workbook changed. Cancel and add it as ingredient again to review the current values.');
          reviewEngine.beginPass();
          const context=mealLogContext(book,source,reviewEngine);
          for(const [field]of context.fields)values[field]=mealLogFieldText(source,row,field,context.fields,reviewEngine);
          const details=book.foodCapture?.loggedDetails?.[`${context.table.id}:${row}`]??{},restaurant=restaurantName(book,details);
          const fingerprint=()=>{
            const currentEngine=engine;
            if(currentEngine.book!==book)throw Error('This workbook changed. Cancel and add it as ingredient again to review the current values.');
            currentEngine.beginPass();
            const current=mealLogContext(book,source,currentEngine);
            return JSON.stringify([source.mealLog,source.rows.some(item=>item.id===row),current.table.id,current.table.rows.includes(row),
              current.blocks.find(block=>block.rows.slice(1).includes(row))?.header,
              [...current.fields].map(([field,column])=>[field,column.id,column.column,source.cells[key(row,column.column)],
                mealLogFieldText(source,row,field,current.fields,currentEngine)]),
              book.foodCapture?.loggedDetails?.[`${current.table.id}:${row}`],book.foodCapture?.restaurants]);
          };
          const expected=fingerprint(),expectedBook=book;
          reviewIngredientPromotion(dialog,values,details.restaurant&&restaurant!==homeCookedRestaurant?restaurant:'',reference=>{
            if(book!==expectedBook||sheet()!==source||fingerprint()!==expected)throw Error('This logged food changed. Cancel and add it as ingredient again to review the current values.');
            const ok=mutate('Add logged food to Ingredients',()=>{addMealIngredient(book,source,row,reference);});
            if(ok){mealManual.delete(row);mealPanel?.refresh();}return ok;
          });
        }catch(error){flash(error);}
      },
      history:name=>{void action(name);},error:e=>{if(mealPanel?.prepareToLeave()===false){flash(e);return;}mealPanel?.dispose();mealPanel=undefined;document.body.classList.remove('meal-log-open');flash(e);}
    },tab);
    document.body.classList.add('meal-log-open');
    render({preserveViewport:true});mealPanel.refresh();
    if(tab==='formal'){if(initialRow)mealPanel.reveal(initialRow,initialField,!!initialField);else mealPanel.bottom();}
    else if(tab==='table'||tab==='ingredients')mealPanel.revealIngredientsSelection(tab);
  }catch(error){flash(error);}
}
let groupControls:ReturnType<typeof mountGroupControls>|undefined,groupMenuOpen=false,groupMenuSheet='';
let groupManager:{refresh:()=>void;paint:()=>void;close:()=>void}|undefined;
let expandedEditor:{input:HTMLTextAreaElement;controller:AbortController;position:()=>void}|undefined;
function closeExpandedEditor():void{
  expandedEditor?.controller.abort();expandedEditor?.input.remove();expandedEditor=undefined;
}
let dropdownAssignmentGrid=true;
let resizing:{axis:'column'|'row';id:string;sheet:string;start:number;size:number;position:number;pointer:number;capture:HTMLElement}|undefined;
let paintGridColumnResize:((id:string,size:number)=>void)|undefined,validateGridColumnLayout:(()=>void)|undefined;
let workbookView:{sheet:string;selected:typeof selected;anchor:typeof anchor;kind:'cells'|'rows'|'columns';scroll:number;left:number;scope?:string;tableMode?:boolean;target?:string}|undefined;
const activeReference=()=>book.references?.find(s=>s.id===referenceId);
const gridReference=()=>{const source=activeReference();return source?referenceView(book,source):undefined;};
const editableReference=()=>!activeReference()||activeReference()!.kind!=='derived';
const inGrid=(r:number,c:number)=>{const view=gridReference(),s=sheet();return!!s.rows[r]&&!!s.columns[c]&&!maskedCell(s.rows[r].id,s.columns[c].id)&&(!view||view.rows.includes(s.rows[r].id)&&view.columns.includes(s.columns[c].id));};
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('fnt-edits') : undefined;
const clipboardId=uid();
const sheet = () => allSheets(book).find(s => s.id === sheetId)!;
const current = () => getCell(sheet(),sheet().rows[selected.r].id,sheet().columns[selected.c].id);
const bounds = () => ({r1:Math.min(anchor.r,selected.r),r2:Math.max(anchor.r,selected.r),c1:Math.min(anchor.c,selected.c),c2:Math.max(anchor.c,selected.c)});
const scopedSelectionTable=()=>allTables(book).find(table=>table.id===selectionScope&&table.sheet===sheetId);
const currentSelections=()=>{
  const ranges=selectionRanges(sheet(),bounds(),extraSelections,scopedSelectionTable(),allTables(book));
  if(!calendarRows||selectionKind==='columns')return ranges;
  const visibleRows=calendarRows;
  return mergeSelectionRanges(ranges.flatMap(range=>{
    const first=visibleRows.indexOf(range.r1),last=visibleRows.indexOf(range.r2);
    const visible=first<0||last<0?visibleRows.filter(r=>r>=range.r1&&r<=range.r2):visibleRows.slice(Math.min(first,last),Math.max(first,last)+1);
    return visible.map(row=>({...range,r1:row,r2:row}));
  }));
};
let datePage=0,calendarRows:number[]|undefined,calendarPlan:DatePages|undefined,calendarContext='',calendarTail:number[]=[];
let masterBottomPending=false,masterLandingScroll:number|undefined;
type SavedGridView={scroll:number;left:number;atBottom?:boolean;datePage?:number};
let datePageCache:{generation:number;book:Workbook;sheet:string;config:string;day:string;plan:DatePages}|undefined;
const pagination=()=>referenceId?undefined:sheet().pagination??paginationDefault(book,sheet());
function getDatePlan(s:Sheet,config:DatePagination):DatePages{
  const key=JSON.stringify(config),day=new Date().toDateString();
  if(datePageCache?.generation===generation&&datePageCache.book===book&&datePageCache.sheet===s.id&&datePageCache.config===key&&datePageCache.day===day)return datePageCache.plan;
  const plan=buildDatePages(book,s,config,engine);datePageCache={generation,book,sheet:s.id,config:key,day,plan};return plan;
}
function goDatePage(index:number):void{
  if(!calendarPlan)return;
  datePage=Math.max(0,Math.min(index,calendarPlan.pages.length));
  const rows=datePage===calendarPlan.pages.length?calendarPlan.unassigned:calendarPlan.pages[datePage];
  selected.r=rows[0]??calendarPlan.header;anchor={...selected};selectionKind='cells';extraSelections=[];scrollTarget={row:selected.r,contextRows:0,align:'nearest'};
  masterBottomPending=datePage===0&&isMasterSheet(book,sheet());render();
}
function renderRestoredView(view?:SavedGridView):void{
  const master=!referenceId&&isMasterSheet(book,sheet()),restore=master&&(view?.atBottom===false||matchesSavedTextEditorTarget());
  masterBottomPending=master&&!restore;scrollTarget=undefined;
  if(master){datePage=restore?view?.datePage??0:0;calendarContext=sheetId;}
  render();
  if(view){
    const grid=root.querySelector<HTMLElement>('#grid-scroll')!;
    if(!master||restore)grid.scrollTop=calendarPlan&&!master?0:view.scroll;
    grid.scrollLeft=view.left;drawRowWindow?.();rememberView();
  }
}
function openDatePagePicker():void{
  const plan=calendarPlan,anchor=root.querySelector<HTMLElement>('[data-action="date-range"]');
  if(!plan?.ranges.length||!anchor)return;
  closeCellDropdown?.();
  const popup=document.createElement('div'),controller=new AbortController(),range=plan.ranges[datePage]??plan.ranges[0],owner=sheetId;
  popup.className='cell-dropdown cell-date-picker date-page-picker';popup.setAttribute('role','group');popup.setAttribute('aria-label','Date page picker');
  popup.innerHTML=`<div class="dropdown-panel"><form><div class="button-row"><input id="date-page-jump" aria-label="Go to date" type="date" min="${excelDateText(plan.ranges.at(-1)!.start)}" max="${excelDateText(plan.ranges[0].end)}" value="${excelDateText(range.end)}" required><button class="icon-button" type="button" aria-label="Close date page picker">${toolbarIcon('close')}</button></div><p class="dropdown-source-error" role="alert" hidden></p></form></div>`;
  const input=popup.querySelector<HTMLInputElement>('input')!,message=popup.querySelector<HTMLElement>('[role="alert"]')!;
  const close=()=>{controller.abort();popup.remove();if(closeCellDropdown===close)closeCellDropdown=undefined;};
  const position=()=>{
    if(!anchor.isConnected){close();return;}
    const rect=anchor.getBoundingClientRect(),viewport=visualViewport,left=viewport?.offsetLeft??0,top=viewport?.offsetTop??0,width=viewport?.width??innerWidth,height=viewport?.height??innerHeight;
    popup.style.width=Math.min(300,width-12)+'px';const box=popup.getBoundingClientRect();
    popup.style.left=Math.max(left+6,Math.min(rect.left,left+width-box.width-6))+'px';
    popup.style.top=Math.max(top+6,Math.min(rect.bottom+4,top+height-box.height-6))+'px';
  };
  const apply=()=>{
    if(!input.value||!input.reportValidity())return;
    try{
      if(owner!==sheetId||pagination()?.mode!=='calendar')throw Error('The sheet view changed. Open the date picker again.');
      const serial=parseDateInput(input.value),index=serial===undefined?-1:pageForDate(getDatePlan(sheet(),pagination()!),serial);
      if(index<0)throw Error('Choose a date within the logged calendar range.');
      close();goDatePage(index);
    }catch(e){message.hidden=false;message.textContent=String(e);position();}
  };
  closeCellDropdown=close;
  input.onchange=apply;popup.querySelector('form')!.onsubmit=e=>{e.preventDefault();apply();};
  popup.querySelector('button')!.onclick=close;
  popup.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close();anchor.focus({preventScroll:true});}e.stopPropagation();};
  document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target as Node)&&!anchor.contains(e.target as Node))close();},{capture:true,signal:controller.signal});
  document.addEventListener('scroll',position,{capture:true,signal:controller.signal});window.addEventListener('resize',position,{signal:controller.signal});visualViewport?.addEventListener('resize',position,{signal:controller.signal});
  document.body.append(popup);position();input.focus({preventScroll:true});
  if(input.showPicker)try{input.showPicker();}catch(e){message.hidden=false;message.textContent=`Use the date field to choose a page. ${String(e)}`;position();}
}
function openPageSettings():void{
  const s=sheet(),tables=allTables(book).filter(t=>t.sheet===s.id),config=pagination(),owner=tables.find(t=>t.id===config?.table)??tables.find(t=>t.columns.some(c=>c.name==='Date'))??tables[0];
  if(!owner){flash('Create a table with a Date field before enabling date pages. One page remains available.');return;}
  dialog('Page settings',`<form><label>Display<select id="page-display"><option value="one">One page</option><option value="calendar">Date pages</option></select></label><label>Date table<select id="page-table">${tables.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label><label>Date column<select id="page-date"></select></label><label>Day header marker<select id="page-marker"></select></label><label>Calendar days per page<input id="page-days" type="number" min="1" max="2958466" step="1" value="${config?.days??90}" required></label><p class="muted">Pages start with the latest calendar window, with entries oldest-to-newest inside each page. Next goes to older windows. Day headers keep their following rows together. Missing dates remain accessible separately; records are never reordered.</p><button class="primary">Apply page settings</button></form>`,d=>{
    const mode=d.querySelector<HTMLSelectElement>('#page-display')!,table=d.querySelector<HTMLSelectElement>('#page-table')!,date=d.querySelector<HTMLSelectElement>('#page-date')!,marker=d.querySelector<HTMLSelectElement>('#page-marker')!;
    mode.value=config?.mode??'one';table.value=owner.id;
    const fields=()=>{const owner=tables.find(t=>t.id===table.value)!;date.innerHTML=owner.columns.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');marker.innerHTML='<option value="">Each row has its own date</option>'+owner.columns.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');date.value=owner.columns.find(c=>c.id===config?.column)?.id??owner.columns.find(c=>c.name==='Date')?.id??owner.columns[0].id;marker.value=owner.columns.find(c=>c.id===config?.marker)?.id??owner.columns.find(c=>c.name==='isDay'||c.name==='Meal')?.id??'';};
    table.onchange=fields;fields();
    d.querySelector('form')!.onsubmit=e=>{
      e.preventDefault();const next:DatePagination={mode:mode.value as DatePagination['mode'],days:Number(d.querySelector<HTMLInputElement>('#page-days')!.value),table:table.value,column:date.value,...(marker.value?{marker:marker.value}:{})};
      try{validatePagination(next);if(next.mode==='calendar')buildDatePages(book,s,next,engine);}catch(e){flash(e);return;}
      datePage=0;calendarContext='';if(mutateMetadata('Change page settings',()=>{s.pagination=next;},[[...sheetPath(s),'pagination']]))d.close();
    };
  });
}
function openDaySettings():void{
  if(referenceId||!isMasterSheet(book,sheet()))return;
  const menu=root.querySelector<HTMLDetailsElement>('.day-create details');if(menu)menu.open=false;
  const s=sheet(),sourceBook=book,sourceGeneration=generation;
  let context:ReturnType<typeof masterLogging>;
  let editor:ReturnType<typeof editNewDayFoods>;
  try{context=masterLogging(book,s);editor=editNewDayFoods(book,s);}catch(error){flash(error);return;}
  const config=context.config,nextDate=nextLoggingDate(config);
  dialog('New day settings',`<form><label>Weight<input id="logging-weight" type="number" step="any" inputmode="decimal" value="${esc(config.weight??4)}" required></label><label>Next logging date<input id="logging-date" type="date" value="${nextDate===null?'':excelDateText(nextDate)}" required></label><label class="inline"><input id="logging-reset" type="checkbox">Reset to today</label><label>Direction<select id="logging-direction"><option value="forward">Forward</option><option value="backward">Backward</option></select></label><div class="button-row" id="logging-exercise"><label class="inline"><input id="logging-pull-exercise" type="checkbox" ${config.pullExercise!==false?'checked':''}>Pull exercise from</label><label class="inline"><input id="logging-exercise-days" type="text" data-field-variant="underline" inputmode="numeric" size="1" pattern="[0-9]+" aria-label="Exercise days ago" value="${config.exerciseDaysAgo??defaultExerciseDaysAgo}" required ${config.pullExercise===false?'disabled':''}>days ago</label></div><div data-new-day-foods></div><button class="primary">Apply settings</button></form>`,d=>{
    const weight=d.querySelector<HTMLInputElement>('#logging-weight')!;
    const date=d.querySelector<HTMLInputElement>('#logging-date')!,reset=d.querySelector<HTMLInputElement>('#logging-reset')!,direction=d.querySelector<HTMLSelectElement>('#logging-direction')!;
    const pullExercise=d.querySelector<HTMLInputElement>('#logging-pull-exercise')!,exerciseDays=d.querySelector<HTMLInputElement>('#logging-exercise-days')!;
    pullExercise.onchange=()=>{exerciseDays.disabled=!pullExercise.checked;};
    direction.value=config.direction;const directionField=mountSelectDropdown(direction);let beforeReset=date.value,todayFloor=config.todayFloor===true;
    reset.onchange=()=>{if(reset.checked){beforeReset=date.value;date.value=excelDateText(localToday())!;}else date.value=beforeReset;todayFloor=reset.checked&&direction.value==='forward';};
    const manualDate=()=>{reset.checked=false;todayFloor=false;};
    date.oninput=manualDate;date.onchange=manualDate;
    direction.onchange=()=>{if(direction.value==='backward'){todayFloor=false;reset.checked=false;}};
    const cards=d.querySelector<HTMLElement>('[data-new-day-foods]')!,controller=new AbortController(),manual=new Set<string>(),dirty=new Set<HTMLInputElement|HTMLTextAreaElement>(),calculated=new Map<string,MealCalculationSnapshot>(),cardShapes=new Map<string,string>();
    let workingEngine=new Engine(editor.book),copy:MealFoodCopy|undefined;
    const edit=(change:()=>void):boolean=>{
      const before=editSnapshot(editor.book,new Set([editor.sheet.id])),entries=editor.entries.map(entry=>({...entry}));
      try{change();workingEngine=new Engine(editor.book);return true;}catch(error){
        const page=before.sheets.find(page=>page.id===editor.sheet.id)!;
        Object.assign(editor.book,before);Object.assign(editor.sheet,page);
        editor.book.sheets[editor.book.sheets.findIndex(page=>page.id===editor.sheet.id)]=editor.sheet;
        editor.entries.splice(0,editor.entries.length,...entries);workingEngine=new Engine(editor.book);
        flash(error);return false;
      }
    };
    const draw=()=>{
      const focused=document.activeElement,active=focused instanceof HTMLInputElement||focused instanceof HTMLTextAreaElement?focused:undefined;
      const activeRow=active?.closest<HTMLElement>('[data-log-card]')?.dataset.logCard,activeField=active?.dataset.logField,caret=active?[active.selectionStart,active.selectionEnd]:undefined;
      const context=mealLogFieldContext(editor.book,editor.sheet),config=mealLogConfig(editor.book,editor.sheet);
      const fields=Object.fromEntries([...context.fields].map(([field,column])=>[field,{name:column.name,numeric:field!=='food'&&field!=='unit'&&field!=='notes'}]));
      const rows=editor.entries.map(entry=>{
        const food=getCell(editor.sheet,entry.id,context.fields.get('food')!.column);
        const row:MealLogView['rows'][number]={id:entry.id,values:Object.fromEntries(mealFields.map(field=>[field,mealLogFieldText(editor.sheet,entry.id,field,context.fields,workingEngine)])),calculated:[],manual:manual.has(entry.id)||!food.binding&&!food.formula&&!food.recipeSelection&&(food.value!=null&&food.value!==''||!cellValidation(editor.sheet,entry.id,context.fields.get('food')!.column,editor.book)),needsNutrition:false,totals:'',
          ...(food.binding&&food.binding.table===config.meals?{meal:food.binding.row}:{}),...(food.binding&&food.binding.table===config.ingredients?.table?{ingredient:food.binding.row}:{})};
        return row;
      });
      const existing=new Map([...cards.querySelectorAll<HTMLElement>('[data-log-card]')].map(card=>[card.dataset.logCard!,card]));
      cards.querySelector('[data-new-day-add]')?.remove();
      if(!rows.length)cards.insertAdjacentHTML('beforeend',`<button type="button" class="icon-button" data-new-day-add aria-label="+ Food" title="+ Food">${toolbarIcon('add-food')}</button>`);
      const identities=new Set(editor.entries.map(entry=>entry.id));
      for(const [id,card]of existing)if(!identities.has(id)){card.remove();cardShapes.delete(id);}
      for(const [index,row]of rows.entries()){
        const shape=JSON.stringify([fields,row.manual,row.meal,row.ingredient]);
        if(!existing.has(row.id)||cardShapes.get(row.id)!==shape){
          const template=document.createElement('template');
          template.innerHTML=mealLogFoodCardHtml(fields,row,index,{checked:editor.entries[index].checked});
          const card=template.content.querySelector<HTMLElement>('[data-log-card]')!;
          card.querySelector('.meal-log-field>span')!.remove();
          for(const section of card.querySelectorAll('.meal-log-macros,.meal-log-notes,.meal-log-quantities'))section.remove();
          existing.get(row.id)?.replaceWith(card);existing.set(row.id,card);cardShapes.set(row.id,shape);
        }
      }
      let following:HTMLElement|null=null;
      for(let index=rows.length-1;index>=0;index--){
        const card=existing.get(rows[index].id)!;
        if(card.parentElement!==cards||card.nextSibling!==following)cards.insertBefore(card,following);
        following=card;
      }
      for(const [index,entry]of editor.entries.entries()){
        const card=cards.querySelector<HTMLElement>(`[data-log-card="${entry.id}"]`)!;
        card.setAttribute('aria-label',`Food ${index+1}`);
        const included=card.querySelector<HTMLInputElement>('[data-new-day-checked]')!;
        included.checked=entry.checked;included.setAttribute('aria-label',`Include food ${index+1}`);
        const checkbox=card.querySelector<HTMLInputElement>('[data-log-raw]');
        if(checkbox)checkbox.checked=rawValue(mealLogFieldText(editor.sheet,entry.id,'raw',context.fields,workingEngine));
        const binding=getCell(editor.sheet,entry.id,context.fields.get('food')!.column).binding;
        if(binding&&(binding.table===config.meals||binding.table===config.ingredients?.table))checkbox?.closest('label')!.remove();
        if(binding&&binding.table===config.meals)card.querySelector('.meal-log-quantities')?.remove();
        card.querySelector<HTMLButtonElement>('[data-log-move="-1"]')!.disabled=index===0;
        card.querySelector<HTMLButtonElement>('[data-log-move="1"]')!.disabled=index===editor.entries.length-1;
        card.querySelector<HTMLButtonElement>('[data-log-paste]')!.disabled=!copy;
        for(const input of card.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('[data-log-field]')){
          const name=input.dataset.logField as MealField,field=context.fields.get(name),cell=field&&getCell(editor.sheet,entry.id,field.column),raw=rows[index].values[name]??'',value=input===document.activeElement?raw:nutritionFieldText(name,raw);
          if(!dirty.has(input)&&input.value!==value)input.value=value;
          input.classList.toggle('calculated',!!(cell?.formula||cell?.binding));
        }
      }
      if(activeRow&&active&&!active.isConnected){
        const attribute=activeField?`[data-log-field="${activeField}"]`:active.hasAttribute('data-log-raw')?'[data-log-raw]':'[data-new-day-checked]';
        const input=cards.querySelector<HTMLInputElement|HTMLTextAreaElement>(`[data-log-card="${activeRow}"] ${attribute}`);
        input?.focus({preventScroll:true});if(input&&caret?.[0]!=null&&caret[1]!=null)input.setSelectionRange(caret[0],caret[1]);
      }
      dirty.clear();keyboards.refresh();
    };
    const write=(input:HTMLInputElement|HTMLTextAreaElement)=>{
      if(!dirty.has(input))return true;
      const field=input.dataset.logField as MealField,column=mealLogFieldContext(editor.book,editor.sheet).fields.get(field);
      if(!column){flash('The food field mapping changed. Reopen New day settings.');return false;}
      const saved=edit(()=>writeMealLogText(editor.book,editor.sheet,input.dataset.logRow!,column.column,field,input.value,workingEngine));
      if(saved)dirty.delete(input);
      return saved;
    };
    const flush=()=>[...dirty].every(write);
    cards.oninput=event=>{const input=event.target;if(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)if(input.hasAttribute('data-log-field'))dirty.add(input);};
    // Flush before display formatting; identical input events may not emit change.
    cards.addEventListener('focusout',event=>{
      const input=event.target;
      if((input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)&&input.hasAttribute('data-log-field')&&!write(input))event.stopImmediatePropagation();
    },{signal:controller.signal});
    cards.onchange=event=>{
      const input=event.target;if(!(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement))return;
      const row=input.closest<HTMLElement>('[data-log-card]')?.dataset.logCard;
      if(!row)return;
      if(input instanceof HTMLInputElement&&input.hasAttribute('data-new-day-checked'))editor.entries.find(entry=>entry.id===row)!.checked=input.checked;
      else if(input instanceof HTMLInputElement&&input.hasAttribute('data-log-raw')){
        if(!edit(()=>{
          const config=mealLogConfig(editor.book,editor.sheet),{table}=mealLogFieldContext(editor.book,editor.sheet);
          const column=ensureMealDetailColumn(editor.book,editor.sheet,table,'raw',config.fields);editor.sheet.mealLog=config;
          writeMealLogText(editor.book,editor.sheet,row,column.column,'raw',String(input.checked),workingEngine);
        }))return;
      }else if(!write(input))return;
      draw();
    };
    cards.onkeydown=event=>{
      if(event.key!=='Enter'||!(event.target instanceof HTMLInputElement)||!event.target.hasAttribute('data-log-field'))return;
      event.preventDefault();const inputs=[...cards.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('[data-log-field]')],next=inputs[inputs.indexOf(event.target)+1];
      if(flush()){draw();if(next)cards.querySelector<HTMLElement>(`[data-log-row="${next.dataset.logRow}"][data-log-field="${next.dataset.logField}"]`)?.focus();}
    };
    cards.onclick=event=>{
      const target=event.target instanceof Element?event.target.closest<HTMLElement>('button,[data-log-field="food"]'):null;
      if(!target||!flush())return;
      if(target.hasAttribute('data-new-day-add')){if(edit(()=>{editor.add();}))draw();return;}
      if(target instanceof HTMLInputElement&&!target.readOnly)return;
      const row=target.closest<HTMLElement>('[data-log-card]')!.dataset.logCard!,entry=editor.entries.findIndex(entry=>entry.id===row);
      if(target.hasAttribute('data-log-dropdown')||target instanceof HTMLInputElement&&target.readOnly){
        const column=mealLogFieldContext(editor.book,editor.sheet).fields.get('food')!.column;
        openCellDropdown(target,true,undefined,{sheet:editor.sheet,row,column,placement:'above',manual:()=>{
          if(edit(()=>{calculated.set(row,useManualMealFood(editor.book,editor.sheet,row,workingEngine));})){manual.add(row);draw();cards.querySelector<HTMLInputElement>(`[data-log-row="${row}"][data-log-field="food"]`)?.focus();}
        },linked:()=>restoreMealFoodCalculations(editor.book,editor.sheet,row,calculated.get(row)??new Map()),
        chosen:()=>{manual.delete(row);calculated.delete(row);workingEngine=new Engine(editor.book);draw();cards.querySelector<HTMLInputElement>(`[data-log-row="${row}"][data-log-field="food"]`)?.focus({preventScroll:true});},
        restoreFocus:()=>cards.querySelector<HTMLInputElement>(`[data-log-row="${row}"][data-log-field="food"]`)?.focus({preventScroll:true})},
        {book:editor.book,engine:workingEngine,mutate:(_label,change)=>edit(typeof change==='function'?change:change.apply),transient:true});
        return;
      }
      if(edit(()=>{
        if(target.hasAttribute('data-log-copy'))copy=copyMealFood(editor.book,editor.sheet,row);
        else if(target.hasAttribute('data-log-paste')){if(!copy)throw Error('Copy a food before pasting.');pasteMealFood(editor.book,editor.sheet,row,copy);manual.delete(row);calculated.delete(row);}
        else if(target.hasAttribute('data-log-insert'))editor.add(row);
        else if(target.hasAttribute('data-log-delete')){deleteRows(editor.book,editor.sheet,[row]);editor.entries.splice(entry,1);}
        else if(target.hasAttribute('data-log-move')){
          const direction=Number(target.dataset.logMove) as -1|1,next=entry+direction;
          if(next<0||next>=editor.entries.length)throw Error('This food is already at the boundary.');
          moveMealFood(editor.book,editor.sheet,row,direction,workingEngine);
          editor.entries.splice(next,0,editor.entries.splice(entry,1)[0]);
        }
      }))draw();
    };
    mountNutritionDisplay(cards,'[data-log-row][data-log-field]','logField',(input,field)=>{
      if(!editor.entries.some(entry=>entry.id===input.dataset.logRow))throw Error('The New day food changed. Reopen New day settings before editing.');
      return mealLogFieldText(editor.sheet,input.dataset.logRow!,field as MealField,mealLogFieldContext(editor.book,editor.sheet).fields,workingEngine);
    },flash,controller.signal);
    const keyboards=mountFieldKeyboards(cards,flash,controller.signal);draw();
    d.addEventListener('close',()=>{controller.abort();directionField.dispose();closeCellDropdown?.();},{once:true});
    d.querySelector('form')!.onsubmit=e=>{
      e.preventDefault();if(!flush())return;
      if(book!==sourceBook||generation!==sourceGeneration){flash('The workbook changed. Reopen New day settings before applying.');return;}
      const foods=editor.capture();
      const next={...config,totals:[...config.totals],foods,weight:weight.value.trim()?Number(weight.value):NaN,nextDate:parseDateInput(date.value)??null,direction:direction.value as typeof config.direction,pullExercise:pullExercise.checked,exerciseDaysAgo:Number(exerciseDays.value)};
      if(todayFloor&&next.direction==='forward')next.todayFloor=true;else delete next.todayFloor;
      try{if(next.nextDate===null)throw Error('Choose a valid next logging date.');validateDayLogging(next);}catch(error){flash(error);return;}
      if(mutate('Change new day settings',()=>{
        const mapped=mealLogConfig(book,s);
        if(foods.some(food=>food.cells.raw!==undefined))ensureMealDetailColumn(book,s,context.table,'raw',mapped.fields);
        s.mealLog=mapped;s.dayLogging=next;
      }))d.close();
    };
  });
}
const selectionMode=()=>extraSelections.every(area=>area.kind===selectionKind&&area.table===selectionScope)?selectionKind:'cells';
function selectionPaintPosition(row:number,column:number,displayRow:number,displayColumn:number):{r:number;c:number}{
  const mode=selectionScope?'cells':selectionMode();
  return{r:mode==='rows'?displayRow:row,c:mode==='columns'?displayColumn:column};
}
const selectedAxisIndices=(axis:'row'|'column')=>{
  const ranges=currentSelections(),items=axis==='row'?sheet().rows:sheet().columns;
  return selectionAxisIndices(ranges,axis,items.length);
};
function moveToEdgeTarget(){
  if(referenceId||selectionMode()==='columns'||extraSelections.some(area=>area.table!==selectionScope))return;
  const s=sheet(),roots=selectedAxisIndices('row').map(i=>s.rows[i].id);
  const active=tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id)??tableAt(book,s.id,s.rows[anchor.r].id,s.columns[anchor.c].id);
  const candidates=allTables(book).filter(table=>table.sheet===s.id&&roots.every(id=>table.rows.includes(id)));
  const table=scopedSelectionTable()??(tableSelectionTarget?candidates.find(table=>table.id===tableSelectionTarget):active??(candidates.length===1?candidates[0]:undefined));
  if(!table)return;
  const local=tableSelectionMode||!!selectionScope;
  const groups=s.groups.filter(group=>local?group.table===table.id:!group.table),rows=summaryMoveMembers({...s,groups},'row',roots,local?table.id:undefined);
  if(!rows.length||rows.some(id=>!table.rows.includes(id)))return;
  return{table,rows,local};
}
function moveSelectionToEdge(edge:'top'|'bottom'):void{
  const target=moveToEdgeTarget();
  if(!target){flash('Select data rows or a summary group within one table, not its header or neighboring cells.');return;}
  const {table,rows,local}=target,s=sheet(),boundary=s.rows.findIndex(row=>row.id===(edge==='top'?table.header:table.rows.at(-1)))+1,members=new Set(rows);
  const edgeRows=local?(edge==='top'?table.rows.slice(0,rows.length):table.rows.slice(-rows.length)):
    s.rows.slice(edge==='top'?boundary:boundary-rows.length,edge==='top'?boundary+rows.length:boundary).map(row=>row.id);
  if(edgeRows.length===rows.length&&edgeRows.every(id=>members.has(id)))return;
  const label=edge==='top'?'Move to top':'Move to bottom';
  if(local){runTableEdit(table.id,'row',{kind:'move',ids:rows,boundary},label,{reveal:true});return;}
  mutate(label,()=>{
    protectMasterRowDates();
    const at=moveRows(book,s,rows,boundary);
    movingRows=movingColumns=undefined;clearMovePreview();extraSelections=[];selectionScope=undefined;
    anchor={r:at,c:0};selected={r:at+rows.length-1,c:s.columns.length-1};selectionKind='rows';page=Math.floor(at/60);scrollTarget=at;
  });
}
let hypotheticalView:{generation:number;sheet:Sheet;row:{members:Set<string>;projection:ReturnType<typeof hypotheticalProjection>};column:{members:Set<string>;projection:ReturnType<typeof hypotheticalProjection>}}|undefined;
function hypotheticalSelection(){
  const mode=selectionMode();if(mode!=='rows'&&mode!=='columns')return;
  const axis:Group['axis']=mode==='rows'?'row':'column',items=axis==='row'?sheet().rows:sheet().columns;
  const ids=selectedAxisIndices(axis).map(i=>items[i].id),table=scopedSelectionTable();
  const cached=hypotheticalView?.generation===generation&&hypotheticalView.sheet===sheet()?hypotheticalView[axis]:undefined;
  const members=cached?.members??hypotheticalMembers(sheet(),axis);
  const projection=table?(cached?.projection??hypotheticalProjection(book,sheet(),axis)):undefined;
  return{axis,ids,table:table?.id,tagged:ids.filter(id=>table&&projection?(axis==='row'?projection(id,table.columns[0].column):projection(table.header,id)):members.has(id)).length};
}
function beginSelection(e:MouseEvent|PointerEvent,kind:typeof selectionKind):void{
  if(e.ctrlKey||e.metaKey){if(!e.shiftKey||selectionKind!==kind)extraSelections.push(captureSelection(sheet(),bounds(),selectionKind,scopedSelectionTable()));}
  else extraSelections=[];
  if(kind==='cells'){selectionScope=undefined;extendHeaderSelection=false;}
}
function headerSelection(e:MouseEvent,axis:'row'|'column',index:number):void{
  const s=sheet(),kind=axis==='row'?'rows':'columns',tables=gridReference()?.table?[gridReference()!.table!]:allTables(book);
  const requestedExtension=e.shiftKey||extendHeaderSelection;extendHeaderSelection=false;
  const apply=(table?:typeof book.tables[number])=>{
    const items=axis==='row'?s.rows:s.columns,source=table?groupProjection?.axis(table.id,axis,items[index].id):items[index].id;
    if(table&&!source){flash('This part of the table is collapsed. Expand its group to select those records.');return;}
    const logical=source?items.findIndex(item=>item.id===source):index;
    const extend=requestedExtension&&selectionKind===kind&&selectionScope===table?.id;
    const range=table?tableHeaderBounds(s,table,axis,logical,extend?(axis==='row'?anchor.r:anchor.c):undefined):
      axis==='row'?{r1:extend?Math.min(anchor.r,index):index,r2:extend?Math.max(anchor.r,index):index,c1:0,c2:s.columns.length-1}:
      {r1:0,r2:s.rows.length-1,c1:extend?Math.min(anchor.c,index):index,c2:extend?Math.max(anchor.c,index):index};
    beginSelection(e,kind);selectionScope=table?.id;
    if(axis==='row'){anchor={r:extend?anchor.r:logical,c:range.c1};selected={r:logical,c:range.c2};}
    else{anchor={r:range.r1,c:extend?anchor.c:logical};selected={r:range.r2,c:logical};}
    selectionKind=kind;refreshSelection();root.querySelector<HTMLElement>('#grid-scroll')!.focus({preventScroll:true});
  };
  if(!tableSelectionMode){apply();return;}
  let candidates=projectedHeaderTables(s,tables,axis,index);
  if(tableSelectionTarget){
    const locked=candidates.find(table=>table.id===tableSelectionTarget);
    if(locked)apply(locked);
    else flash('This header is outside the chosen table. Choose another table in the toolbar, or turn off Table selection for sheet-wide selection.');
    return;
  }
  if(!candidates.length){apply();return;}
  candidates=viewportSelectionTables(candidates,axis);
  const active=tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id);
  const preferred=candidates.find(table=>table.id===active?.id);
  if(preferred||candidates.length===1){apply(preferred??candidates[0]);return;}
  dialog('Choose selection table',`<p>Several tables use this ${axis==='row'?'row':'column'}. Choose which one to select; adjacent tables will stay untouched.</p><div class="menu">${candidates.map(table=>`<button data-selection-owner="${esc(table.id)}">${esc(table.name)}</button>`).join('')}</div>`,d=>{
    d.querySelectorAll<HTMLButtonElement>('[data-selection-owner]').forEach(button=>button.onclick=()=>{const table=candidates.find(table=>table.id===button.dataset.selectionOwner)!;d.close();apply(table);});
  });
}
function projectedHeaderTables(s:Sheet,tables:Workbook['tables'],axis:'row'|'column',index:number){
  if(axis==='row'||!groupProjection)return headerSelectionTables(s,tables,axis,index);
  return tables.filter(table=>table.sheet===s.id&&groupProjection!.axis(table.id,'column',s.columns[index].id)!==undefined);
}
function refreshTableSelectionControl():void{
  const button=root.querySelector<HTMLButtonElement>('[data-action="table-selection"]');
  const pressed=String(tableSelectionMode);
  if(button&&button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
  const grid=root.querySelector<HTMLElement>('.grid');if(grid&&grid.dataset.tableSelection!==pressed)grid.dataset.tableSelection=pressed;
  tableSelectionControl?.refresh();
  const label=root.querySelector<HTMLElement>('#selection-scope-label');
  const text=selectionScope?`Table: ${scopedSelectionTable()?.name??'missing table'}`:'Sheet selection';
  if(label&&label.textContent!==text)label.textContent=text;
}
function requireRectangle(operation:string):SelectionBounds|undefined{
  const ranges=currentSelections();if(ranges.length===1)return ranges[0];
  flash(`${operation} requires one rectangular range. The unselected cells between your selections will not be changed.`);return;
}
function confineRange(range:SelectionBounds):SelectionBounds{
  const owner=scopedSelectionTable();if(!owner)return range;
  const s=sheet(),rows=s.rows.map((row,i)=>row.id===owner.header||owner.rows.includes(row.id)?i:-1).filter(i=>i>=0),columns=s.columns.map((column,i)=>owner.columns.some(field=>field.column===column.id)?i:-1).filter(i=>i>=0);
  const clipped={r1:Math.max(range.r1,rows[0]),r2:Math.min(range.r2,rows.at(-1)!),c1:Math.max(range.c1,columns[0]),c2:Math.min(range.c2,columns.at(-1)!)};
  if(clipped.r1>clipped.r2||clipped.c1>clipped.c2||s.rows.slice(clipped.r1,clipped.r2+1).some(row=>!rows.includes(s.rows.indexOf(row)))||s.columns.slice(clipped.c1,clipped.c2+1).some(column=>!columns.includes(s.columns.indexOf(column))))throw Error('This operation requires contiguous cells within the selected table.');
  return clipped;
}
function sheetAxisSelectionAllowed(operation:string):boolean{
  if(referenceId||!extraSelections.some(area=>area.table!==selectionScope))return true;
  flash(`${operation} requires one table or sheet scope at a time. Adjacent tables have not been changed.`);return false;
}
function protectMasterRowDates(candidate=book,owner=sheet()):void{
  if(!referenceId&&isMasterSheet(candidate,owner))anchorMasterDates(candidate,owner);
}
function prepareAxisOperation(axis:'row'|'column',index:number):number{
  if(!tableSelectionMode)return index;
  const s=sheet(),view=gridReference(),candidates=projectedHeaderTables(s,view?.table?[view.table]:allTables(book),axis,index);
  let owner=candidates.find(table=>table.id===tableSelectionTarget);
  if(tableSelectionTarget&&!owner)throw Error('This header is outside the chosen table.');
  if(!tableSelectionTarget){
    const nearest=viewportSelectionTables(candidates,axis);
    const active=tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id);
    owner=nearest.find(table=>table.id===(selectionScope??active?.id))??(nearest.length===1?nearest[0]:undefined);
    if(nearest.length>1&&!owner)throw Error('Choose a table using the selection dropdown first.');
  }
  if(owner){
    const items=axis==='row'?s.rows:s.columns,source=groupProjection?.axis(owner.id,axis,items[index].id);
    if(!source)throw Error('This part of the table is collapsed. Expand its group before inserting or moving here.');
    index=items.findIndex(item=>item.id===source);
  }
  const kind=axis==='row'?'rows':'columns';
  if(selectionScope===owner?.id&&selectionMode()===kind&&selectedAxisIndices(axis).includes(index))return index;
  const range=owner?tableHeaderBounds(s,owner,axis,index):axis==='row'?{r1:index,r2:index,c1:0,c2:s.columns.length-1}:{r1:0,r2:s.rows.length-1,c1:index,c2:index};
  selectionScope=owner?.id;extraSelections=[];selectionKind=kind;anchor={r:range.r1,c:range.c1};selected={r:range.r2,c:range.c2};
  return index;
}
function projectedBoundary(table:string,axis:'row'|'column',boundary:number):number{
  const items=axis==='row'?sheet().rows:sheet().columns,slot=items[boundary];
  if(!slot)return boundary;
  const source=groupProjection?.axis(table,axis,slot.id);
  if(source)return items.findIndex(item=>item.id===source);
  for(let i=boundary-1;i>=0;i--){
    const previous=groupProjection?.axis(table,axis,items[i].id);
    if(previous)return items.findIndex(item=>item.id===previous)+1;
  }
  throw Error('Expand the table group before moving its hidden records.');
}
function runTableEdit(tableId:string,axis:'row'|'column',edit:TableAxisEdit,label:string,options:{finish?:(ids:string[])=>void;reveal?:boolean}={}):void{
  try{
    if(!editableReference()||gridReference()?.error)throw Error('This source is read-only or unavailable. Edit its original table instead.');
    const before=book,expected=generation,table=allTables(book).find(t=>t.id===tableId)!;
    const sourceCopy=copied?.sheet===table.sheet?copied:undefined,copyMoves=new Map<string,{row:string;column:string}>();
    const copiedKeys=sourceCopy?new Set(sourceCopy.cells.flatMap((row,i)=>row.map((_,j)=>{const origin=sourceCopy.outlineOrigins?.[i][j]??sourceCopy.origins?.[i][j]??{row:sourceCopy.rows[i],column:sourceCopy.columns[j]};return`${sourceCopy.sheet}:${key(origin.row,origin.column)}`;}))):undefined;
    const candidate=editSnapshot(book);
    if(axis==='row'&&edit.kind==='move')protectMasterRowDates(candidate,allSheets(candidate).find(sheet=>sheet.id===table.sheet)!);
    const plan=planTableAxisEdit(book,tableId,axis,edit,{candidate,trace:copiedKeys?(source,target)=>{if(copiedKeys.has(source)&&(!target||`${target.sheet}:${key(target.row,target.column)}`!==source))copyMoves.set(source,target??{row:'deleted',column:'deleted'});}:undefined}),at=axis==='row'?bounds().r1:bounds().c1;
    confirmTableExpansion(before,plan,table.name,dialog,()=>{
      if(book!==before||generation!==expected){flash('The workbook changed while this edit was open. Select the records or fields and try again.');return false;}
      return mutate(label,()=>{
        book=plan.book;selectionScope=tableId;extraSelections=[];movingRows=movingColumns=undefined;clearMovePreview();
        if(label==='Cut and move table members')copied=undefined;
        if(sourceCopy&&copied===sourceCopy&&copyMoves.size){
          const outlineOrigins=sourceCopy.cells.map((row,i)=>row.map((_,j)=>{const origin=sourceCopy.outlineOrigins?.[i][j]??sourceCopy.origins?.[i][j]??{row:sourceCopy.rows[i],column:sourceCopy.columns[j]};return copyMoves.get(`${sourceCopy.sheet}:${key(origin.row,origin.column)}`)??origin;}));
          copied={...sourceCopy,outlineOrigins};
        }
        const owner=scopedSelectionTable()!,s=sheet(),items=axis==='row'?s.rows:s.columns;
        const owned=axis==='row'?owner.rows:owner.columns.map(field=>field.column);
        options.finish?.(plan.ids);
        const ids=plan.ids.length?plan.ids:owned.filter(id=>items.findIndex(item=>item.id===id)>=at).slice(0,1);
        const chosen=ids.length?ids:owned.slice(-1),positions=chosen.map(id=>items.findIndex(item=>item.id===id));
        if(!positions.length){selected={r:s.rows.findIndex(row=>row.id===owner.header),c:s.columns.findIndex(column=>column.id===owner.columns[0].column)};anchor={...selected};selectionKind='cells';}
        else{
          const first=Math.min(...positions),last=Math.max(...positions),range=tableHeaderBounds(s,owner,axis,last,first);
          anchor={r:range.r1,c:range.c1};selected={r:range.r2,c:range.c2};selectionKind=axis==='row'?'rows':'columns';
        }
        renderedTarget=`${sheetId}:${selected.r}`;scrollTarget=options.reveal?anchor.r:edit.kind==='insert'||edit.kind==='move'?undefined:selected.r;
      },false,edit.kind==='move'&&!options.reveal?{preserveViewport:true}:undefined);
    });
  }catch(error){flash(error);}
}
function requestInsert(axis:'row'|'column',boundary:number,index?:number,requestedCount?:number):void{
  try{
    if(requestedCount!==undefined&&(!Number.isSafeInteger(requestedCount)||requestedCount<1||requestedCount>1000))throw Error('Insert between 1 and 1000 rows or columns at a time.');
    const previousOwner=selectionScope,previousCount=selectionMode()===(axis==='row'?'rows':'columns')?selectedAxisIndices(axis).length:1;
    if(index!==undefined)boundary+=prepareAxisOperation(axis,index)-index;
    const owner=scopedSelectionTable();
    if(owner){
      const count=requestedCount??(previousOwner===owner.id?previousCount:selectionMode()===(axis==='row'?'rows':'columns')?selectedAxisIndices(axis).length:1);
      const at=axis==='row'?Math.max(boundary,sheet().rows.findIndex(row=>row.id===owner.header)+1):boundary;
      runTableEdit(owner.id,axis,{kind:'insert',boundary:at,count},`Insert table ${axis==='row'?'rows':'columns'}`);
    }else mutate(`Insert ${axis==='row'?'rows':'columns'}`,()=>insertDimensions(axis,boundary,requestedCount??(!referenceId&&previousOwner===undefined?previousCount:undefined)));
  }catch(error){flash(error);}
}
function chooseInsertCount(axis:'row'|'column',boundary:number):void{
  const source=book,expected=generation,s=sheet(),scope=selectionScope,range=bounds(),kind=selectionMode(),plural=axis==='row'?'rows':'columns';
  const count=kind===(axis==='row'?'rows':'columns')?selectedAxisIndices(axis).length:1;
  dialog(`Insert ${plural}`,`<form><label>${axis==='row'?'Rows':'Columns'} to insert<input name="count" type="number" min="1" max="1000" step="1" value="${count}" required></label><button class="primary">Insert ${plural}</button></form>`,d=>{
    d.classList.add('popover');
    d.querySelector('.dialog-title')!.outerHTML=`<h2 class="dialog-title">Insert ${plural}</h2>`;
    d.querySelector('form')!.onsubmit=event=>{
      event.preventDefault();
      if(book!==source||generation!==expected||sheet()!==s||selectionScope!==scope||selectionMode()!==kind||JSON.stringify(bounds())!==JSON.stringify(range)){flash('The workbook or selection changed. Choose the insertion position again.');return;}
      const value=Number(d.querySelector<HTMLInputElement>('[name="count"]')!.value);
      if(!Number.isSafeInteger(value)||value<1||value>1000){flash('Insert between 1 and 1000 rows or columns at a time.');return;}
      d.close();requestInsert(axis,boundary,undefined,value);
    };
  });
}
function duplicateSelectedRows():void{
  if(!editableReference()||selectionMode()==='columns'||!sheetAxisSelectionAllowed('Duplicate rows')){flash('Select editable rows or a summary group to duplicate.');return;}
  const s=sheet(),ids=selectedAxisIndices('row').map(index=>s.rows[index].id),owner=scopedSelectionTable();
  if(owner){runTableEdit(owner.id,'row',{kind:'duplicate',ids},'Duplicate selected rows',{reveal:true});return;}
  mutate('Duplicate selected rows',()=>{
    protectMasterRowDates();
    const added=duplicateRows(book,s,ids),positions=added.map(id=>s.rows.findIndex(row=>row.id===id));
    extraSelections=[];selectionScope=undefined;selectionKind='rows';
    anchor={r:positions[0],c:0};selected={r:positions.at(-1)!,c:s.columns.length-1};
    scrollTarget=anchor.r;renderedTarget=`${sheetId}:${selected.r}`;
  });
}
function rememberView():void{
  const s=allSheets(book).find(s=>s.id===sheetId);if(!s?.rows[selected.r]||!s.columns[selected.c])return;
  const grid=root.querySelector<HTMLElement>('#grid-scroll');
  try{
    const atBottom=grid?grid.scrollTop>=(masterLandingScroll??grid.scrollHeight-grid.clientHeight)-3:true;
    const value=JSON.stringify({reference:referenceId??null,sheet:sheetId,row:s.rows[selected.r].id,column:s.columns[selected.c].id,anchorRow:s.rows[anchor.r]?.id,anchorColumn:s.columns[anchor.c]?.id,kind:selectionKind,scope:selectionScope,tableMode:tableSelectionMode,target:tableSelectionTarget,scroll:grid?.scrollTop??0,left:grid?.scrollLeft??0,atBottom,datePage:calendarPlan?datePage:undefined,workbookView});
    sessionStorage.setItem(`fnt-view:${book.id}`,value);
    if(!referenceId)sessionStorage.setItem(`fnt-sheet-view:${book.id}:${sheetId}`,value);
    sessionStorage.setItem('fnt-current-reference',referenceId??'');
  }catch(e){flash(`View preference could not be saved: ${String(e)}`);}
}
function referenceOnSheet(id:string,row?:string,column?:string):string|undefined{
  const sources=book.references?.filter(source=>source.anchor?.sheet===id||allTables(book).some(table=>table.id===source.table&&table.sheet===id))??[];
  return(sources.find(source=>{
    const table=allTables(book).find(table=>table.id===source.table);
    return table&&(!row||table.header===row||table.rows.includes(row))&&(!column||table.columns.some(field=>field.column===column&&(!source.column||field.id===source.column)));
  })??sources[0])?.id;
}
function normalizedBackup(backup:Backup):Backup{
  return{...backup,state:{...backup.state,book:migrateDropdownData(backup.state.book).book}};
}
function adoptSavedWorkbook(target?:string,history:UndoHistory={undo:[],redo:[]}):void{
  clearRetainedSheetPanels();
  nutritionTemplateConnection.replace();
  book=clone(state.book);engine=new Engine(book);generation++;savedGeneration=generation;
  sheetId=book.sheets.some(sheet=>sheet.id===target)?target!:book.sheets[0].id;
  referenceId=undefined;referenceNotice='';workbookView=undefined;selectionScope=undefined;tableSelectionTarget=undefined;selectionTable=undefined;lastVisitedTable=undefined;
  selected={r:0,c:0};anchor={...selected};selectionKind='cells';extraSelections=[];selectedTabs.clear();tabSelectionAnchor=undefined;
  movingRows=movingColumns=undefined;copied=undefined;renderedSheet='';page=0;installUndoHistory(history);cellTextEdit=undefined;
}
function restoreView(remembered?:string|null,saved?:string|null):SavedGridView|undefined{
  try{
    const raw=saved??sessionStorage.getItem(`fnt-view:${book.id}`),legacy=sessionStorage.getItem('fnt-current-reference');
    if(!raw){const source=legacy&&book.references?.some(s=>s.id===legacy)?legacy:remembered&&book.dropdownData?.sheets.some(s=>s.id===remembered)?referenceOnSheet(remembered):undefined;if(source){referenceId=source;const view=gridReference();if(view?.sheet){sheetId=view.sheet.id;selected={r:Math.max(0,view.sheet.rows.findIndex(r=>r.id===(view.rows[1]??view.rows[0]))),c:Math.max(0,view.sheet.columns.findIndex(c=>c.id===view.columns[0]))};anchor={...selected};}}return;}
    const view=JSON.parse(raw);
    if(!view||typeof view.sheet!=='string'||typeof view.row!=='string'||typeof view.column!=='string'||!Number.isFinite(view.scroll)||!Number.isFinite(view.left))throw Error('Invalid saved view preference.');
    const s=allSheets(book).find(s=>s.id===view.sheet);if(!s)return;
    referenceId=typeof view.reference==='string'&&book.references?.some(s=>s.id===view.reference)?view.reference:book.dropdownData?.sheets.some(sheet=>sheet.id===s.id)?referenceOnSheet(s.id,view.row,view.column):undefined;
    if(!referenceId&&!book.sheets.some(sheet=>sheet.id===s.id))return;
    sheetId=s.id;
    selected={r:Math.max(0,s.rows.findIndex(r=>r.id===view.row)),c:Math.max(0,s.columns.findIndex(c=>c.id===view.column))};anchor={r:Math.max(0,s.rows.findIndex(r=>r.id===view.anchorRow)),c:Math.max(0,s.columns.findIndex(c=>c.id===view.anchorColumn))};
    selectionKind=['cells','rows','columns'].includes(view.kind)?view.kind:'cells';
    if(view.tableMode!==undefined&&typeof view.tableMode!=='boolean')throw Error('Invalid saved table-selection mode.');
    if(view.atBottom!==undefined&&typeof view.atBottom!=='boolean'||view.datePage!==undefined&&(!Number.isSafeInteger(view.datePage)||view.datePage<0))throw Error('Invalid saved page position.');
    tableSelectionMode=view.tableMode===true;selectionScope=typeof view.scope==='string'?view.scope:undefined;tableSelectionTarget=typeof view.target==='string'?view.target:undefined;
    if(view.workbookView&&book.sheets.some(s=>s.id===view.workbookView.sheet))workbookView=view.workbookView;
    return{scroll:Math.max(0,view.scroll),left:Math.max(0,view.left),atBottom:view.atBottom,datePage:view.datePage};
  }catch(e){error=`View preference could not be restored: ${String(e)}`;}
}
const inputText = (cell: Cell): string => {
  if(cell.formula)return displayFormula(cell.formula,book);
  if(cell.fractionLiteral)return "'"+String(cell.value??'');
  if(cell.fractionInput){const fraction=parseFraction(cell.fractionInput);if(fraction.kind==='fraction'&&fraction.value===cell.value)return quantityInputText(fraction.value,cell.fractionInput);}
  return cell.binding||cell.recipeSelection?String(scalar(engine.cell(sheetId,sheet().rows[selected.r].id,sheet().columns[selected.c].id))??''):String(cell.value??'');
};
const cellText = (cell: Cell, s: Sheet, r: number,c: number): string => {
  const date=isDateFormat(cell.format?.number)?dateFormatContext(engine,book,s.id,s.rows[r].id,cell):undefined;
  const precision=nutritionCellDecimals(book,s,s.rows[r].id,s.columns[c].id);
  return cachedCellText(engine,s.id,s.rows[r].id,s.columns[c].id,cell,raw=>{
  const value = scalar(raw);
  if (isFault(value)) return value.error;
  if(date?.error)return date.error;
  if (value === null) return '';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') {
    if(!Number.isFinite(value))return '#NUM!';
    if(cell.format?.number==='fraction')return displayFraction(value,cell.fractionInput);
    if(date?.enabled)return displayExcelDate(value,date.year,cell.format?.number==='date-weekday')??'#NUM!';
    return numericCellText(value,cell.format,precision);
  }
  if(date?.enabled&&!cell.dateLiteral){
    const serial=parseDateInput(value,date.year,true);
    if(serial!==undefined)return displayExcelDate(serial,date.year,cell.format?.number==='date-weekday')!;
  }
  return precision!==undefined&&value.trim()!==''&&Number.isFinite(Number(value))?numericCellText(Number(value),cell.format,precision):nutritionText(value);
  },`${date?.key??''}:${precision??''}`);
};
let lastFlashCause:unknown;
function flash(e: unknown): void {
  if(e instanceof NutritionReplacementCommittedError)status='Workbook saved - editing and autosave paused; reopen this page';
  const message=e instanceof Error?e.message:String(e);
  if(message!==store?.connectionError?.message){error=message;lastFlashCause=e;}
  renderStatus();
}
function mutate(label: string, fn:MutationOperation,confirmed=false,renderOptions?:{preserveViewport:boolean},reviewedNutrition?:{source:Workbook;prepared:PreparedNutritionApply;flow:NutritionFlow},cellSheets?:ReadonlySet<string>): boolean {
  if (busy) { flash('Wait for the current save or sync to finish.'); return false; }
  const before = editSnapshot(book,cellSheets);
  const priorBook=book,priorCopy=copied,shape=structureKey(book),metadata=metadataKey(book),cells=new Map(allSheets(before).map(s=>[s.id,s.cells]));
  const apply=typeof fn==='function'?fn:fn.apply,textCommit=typeof fn==='function'?undefined:fn.textCommit;
  let shapeChanged=false,extentChanged=false;
  const failed=(failure:unknown,restoreSelection=false)=>{
    const message=failure instanceof Error?failure.message:String(failure);
    book=before;copied=priorCopy;engine=new Engine(book);
    if(restoreSelection&&textCommit)restoreCellTextCommitSelection(textCommit);
    flash(label==='Choose dropdown option'?'The dropdown choice was not applied. Its cell and table changes were rolled back. '+message:failure);
    render(renderOptions);return false;
  };
  try {
    if(reviewedNutrition&&(reviewedNutrition.source!==priorBook||reviewedNutrition.prepared.alreadyApplied||reviewedNutrition.prepared.plan.revision!==priorBook.revision||reviewedNutrition.prepared.plan.batch!==nutritionFlow(priorBook,reviewedNutrition.flow)?.converter?.batch||!nutritionResponseRequest(priorBook,reviewedNutrition.prepared.plan.batch)))throw Error('The prepared nutrition source changed. Validate the current review before applying.');
    if(textCommit)assertCellTextCommit(textCommit);
    withSharedTextWrites(book,()=>{
      apply();breakEditedIngredientLinks(before,book);refreshReheatLinks(before,book);
      refreshIngredientLinks(book,before);refreshMealIngredients(book,before);
    });
    if(reviewedNutrition&&book!==reviewedNutrition.prepared.book)throw Error('The prepared nutrition target changed. Validate the current review before applying.');
    shapeChanged=shape!==structureKey(book);
    if(shapeChanged)validateGridColumnLayout?.();
    if(!openingExistingData&&(shapeChanged||allSheets(book).some(sheet=>sheet.gridSpace))){
      ensureTableSheetSpace(book);shapeChanged=shape!==structureKey(book);
    }
    const oldSheet=allSheets(before).find(sheet=>sheet.id===sheetId),currentSheet=allSheets(book).find(sheet=>sheet.id===sheetId);
    if(oldSheet&&currentSheet&&(oldSheet.gridSpace||currentSheet.gridSpace)){
      const previous=sheetGridExtent(before,oldSheet),next=sheetGridExtent(book,currentSheet);
      extentChanged=previous.rows!==next.rows||previous.columns!==next.columns;
    }
    if(shapeChanged)refreshMasterFoodDates(book,sheetId);
    const impact=confirmed?'':conversionEditImpact(before,book);
    if(impact){
      const proposed=clone(book),proposedCopy=copied;book=before;copied=priorCopy;engine=new Engine(book);
      draft=undefined;awaitingMutationConfirmation=true;render(renderOptions);
      let attempted=false;
      confirmAction('Change conversion factor?',impact,()=>{
        attempted=true;
        const apply=()=>{book=proposed;if(copied===priorCopy)copied=proposedCopy;};
        if(!textCommit){draft=undefined;cellTextEdit=undefined;}
        const ok=mutate(label,textCommit?{apply,textCommit}:apply,true,renderOptions);
        if(textCommit){
          if(!ok)restoreCellTextCommit(textCommit);
          else if(textCommit.kind==='cell'&&cellTextEdit===textCommit.edit)cellTextEdit=undefined;
        }
      });
      document.querySelector('dialog')?.addEventListener('close',()=>{awaitingMutationConfirmation=false;if(!textCommit||!attempted){draft=undefined;cellTextEdit=undefined;dismissCommittedTextEditor();}renderStatus();});
      return false;
    }
  }
  catch(e) { return failed(e); }
  const changes:{sheet:string;key:string;value?:Cell}[]=[];
  let incremental=priorBook===book&&metadata===metadataKey(book);
  const compared=new WeakMap<object,WeakSet<object>>();
  const same=(a:unknown,b:unknown):boolean=>{
    if(Object.is(a,b))return true;
    if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b)||Array.isArray(a)&&Array.isArray(b)&&a.length!==b.length)return false;
    if(compared.get(a)?.has(b))return true;
    const first=a as Record<string,unknown>,second=b as Record<string,unknown>,keys=Object.keys(first);
    if(keys.length!==Object.keys(second).length||!keys.every(k=>Object.prototype.hasOwnProperty.call(second,k)&&same(first[k],second[k])))return false;
    let matches=compared.get(a);if(!matches)compared.set(a,matches=new WeakSet());matches.add(b);return true;
  };
  {
    for(const s of allSheets(book)){
      const previous=cells.get(s.id);if(!previous||previous===s.cells)continue;
      const old=allSheets(before).find(old=>old.id===s.id)!;
      for(const k of Object.keys(s.cells))if(previous[k]!==s.cells[k]&&(incremental||!same(previous[k],s.cells[k])))changes.push({sheet:s.id,key:k,value:old.cells[k]});
      for(const k of Object.keys(previous))if(!(k in s.cells))changes.push({sheet:s.id,key:k,value:old.cells[k]});
    }
  }
  // Review metadata can change Undo without changing a verified cell paste's layout.
  const cellLayoutUnchanged=!!cellSheets&&incremental&&!shapeChanged;
  try{
    const addresses=changes.map(change=>`${change.sheet}:${change.key}`),cellOnly=incremental&&!shapeChanged,priorReviews=book.foodCapture?.nutritionConflicts;
    // Structural date refreshes can change custom calculations after preparation.
    if(!reviewedNutrition||shapeChanged){
      const nutritionBefore=captureNutritionReview(before,()=>new Engine(before),cellOnly?{cells:new Set(addresses)}:'all');
      if(nutritionBefore.drafts.size||nutritionBefore.logged.size||book.foodCapture?.nutritionConflicts?.length){
        const current=cellOnly&&engine.rebindCells(book,addresses)?engine:new Engine(book);
        queueNutritionReview(book,nutritionBefore,current);engine=current;
      }
    }
    if(priorReviews!==book.foodCapture?.nutritionConflicts)incremental=false;
  }catch(e){return failed(e);}
  let committedEntry:CommittedTextEntry|undefined,retainedMigration:Extract<History,{patch:Patch[]}>|undefined;
  try{
    if(incremental){
      if(!changes.length){copied=priorCopy;if(textCommit)retainCellTextCommit(textCommit);}
      else committedEntry=pushNativeUndo({cells:changes},textCommit);
    }else{
    const entry=structuralUndo(before,book,true);
    if('patch'in entry){
      const parents=new Set(entry.patch.map(p=>JSON.stringify(p.path))),paths=new Map(allSheets(before).map(s=>[s.id,before.sheets.includes(s)?['sheets',before.sheets.indexOf(s)]:['dropdownData','sheets',before.dropdownData!.sheets.indexOf(s)]]));
      const additions:Patch[]=[];
      for(const change of changes){
        const path:Patch['path']=[...paths.get(change.sheet)!,'cells',change.key];
        let covered=false;
        for(let length=1;length<path.length&&!covered;length++)covered=parents.has(JSON.stringify(path.slice(0,length)));
        if(!covered)additions.push({path,exists:change.value!==undefined,value:change.value});
      }
      for(const patch of clone(additions))entry.patch.push(patch);
      // Undo can decline the default layout without applying it again on reopen.
      if(typeof fn!=='function'&&fn.retainCatalogMigrations&&entry.patch.some(patch=>patch.path[0]==='catalogMigrations')){
        retainedMigration=capturePatch(book,[['catalogMigrations']]);
        entry.patch=entry.patch.filter(patch=>patch.path[0]!=='catalogMigrations');
      }
    }
      if('patch'in entry&&!entry.patch.length){copied=priorCopy;if(textCommit)retainCellTextCommit(textCommit);}
      else committedEntry=pushNativeUndo(entry,textCommit);
    }
  }catch(e){return failed(e,true);}
  if(!committedEntry){if(retainedMigration)changed(label,false,false,retainedMigration);render(renderOptions);return true;}
  recordTableEdits(before,book,changes);
  const reset=priorBook!==book||shapeChanged;
  if(!reset){
    engine.invalidate(changes.map(change=>`${change.sheet}:${change.key}`));
  }
  displayedVersion++;
  const entry=committedEntry;
  if(priorCopy&&copied&&copied!==priorCopy)clipboardHistory.set(entry,{current:copied,restore:priorCopy});
  const forward:History='cells'in entry?{cells:entry.cells.map(change=>({sheet:change.sheet,key:change.key,value:clone(allSheets(book).find(s=>s.id===change.sheet)!.cells[change.key])}))}:'patch'in entry?capturePatch(book,entry.patch.map(p=>p.path)):{book:clone(book)};
  if(retainedMigration){if('patch'in forward)forward.patch.push(...retainedMigration.patch);else if(!('book'in forward))scopedChanges.push(retainedMigration);}
  const activity=capturePatch(book,[['tableActivity']]);if('patch'in forward)forward.patch.push(...activity.patch);
  else scopedChanges.push(activity);
  changed(label,reset,false,forward);
  if((incremental||cellLayoutUnchanged)&&!reset&&!extentChanged&&drawRowWindow){drawRowWindow(true,cellLayoutUnchanged);groupManager?.refresh();renderStatus();}else render(renderOptions);
  if(book.foodCapture?.nutritionConflicts?.length&&JSON.stringify(before.foodCapture?.nutritionConflicts)!==JSON.stringify(book.foodCapture.nutritionConflicts))reviewNutritionChanges();
  return true;
}
function sheetPath(s:Sheet=sheet()):Patch['path']{
  const at=book.sheets.findIndex(item=>item.id===s.id),dropdown=book.dropdownData?.sheets.findIndex(item=>item.id===s.id)??-1;
  if(at<0&&dropdown<0)throw Error('This sheet no longer exists.');
  return at>=0?['sheets',at]:['dropdownData','sheets',dropdown];
}
function mutateCell(s:Sheet,row:string,column:string,fn:MutationOperation,reuseRows=false,metadataPaths:Patch['path'][]=[],extraColumns:string[]=[]):boolean{
  if(book.ingredientRelationships){
    const state=book.ingredientRelationships,table=allTables(book).find(table=>table.id===state.meals),ingredients=allTables(book).find(table=>table.id===state.ingredients);
    if(s.id===table?.sheet||s.id===ingredients?.sheet)return mutate('Edit linked ingredient',fn,false,{preserveViewport:true});
  }
  if(getCell(s,row,column).binding?.writeThrough||reheatMealCell(book,s.id,column)){
    try{cellInputTarget(book,s,row,column);}catch(e){flash(e);render();return false;}
    return mutate('Edit linked text',fn);
  }
  if(busy){flash('Wait for the current save or sync to finish.');return false;}
  const hadDraft=draft!==undefined;
  let columns:string[];
  try{columns=[...new Set([...mealQuantityMutationColumns(book,s,row,column),...extraColumns])];}catch(e){flash(e);render();return false;}
  const config=s.mealLog,table=config?allTables(book).find(table=>table.id===config.table):undefined,food=table?.columns.find(field=>field.id===config?.fields.food);
  const tracksNutrition=!!food&&!!table?.rows.includes(row)&&[...mealFields.slice(0,7)].some(field=>table.columns.find(column=>column.id===config?.fields[field])?.column===column);
  const addresses=[...new Set([...columns.map(column=>key(row,column)),...(tracksNutrition?[key(row,food!.column)]:[])])],inverse:History={cells:addresses.map(address=>({sheet:s.id,key:address,value:clone(s.cells[address])}))};
  const nutritionBefore=captureNutritionReview(book,engine,{cells:new Set(addresses.map(address=>`${s.id}:${address}`))}),reviewPath:Patch['path']=book.foodCapture?['foodCapture','nutritionConflicts']:['foodCapture'];
  const tracksReview=nutritionBefore.drafts.size||nutritionBefore.logged.size||book.foodCapture?.nutritionConflicts?.length;
  const reviewInverse=tracksReview?capturePatch(book,[reviewPath]):undefined;
  const extraInverse=metadataPaths.length?capturePatch(book,metadataPaths):undefined;
  const apply=typeof fn==='function'?fn:fn.apply,textCommit=typeof fn==='function'?undefined:fn.textCommit;
  const rollback=(e:unknown)=>{
    for(const change of inverse.cells){if(change.value)s.cells[change.key]=change.value;else delete s.cells[change.key];}
    if(reviewInverse)book=applyUndo(book,reviewInverse).book;
    if(extraInverse)book=applyUndo(book,extraInverse).book;
    engine=new Engine(book);
    const reason=cellTextCheckpointDraftReason(e);
    if(textCommit?.kind==='meal'&&reason){
      try{pushNativeUndo({patch:[]},textCommit,reason);undoNavigationChanged();}
      catch(historyError){flash(Error(`${reason} Its text history could not be retained: ${String(historyError)}`));render();return false;}
    }
    flash(e);render();return false;
  };
  try{if(textCommit)assertCellTextCommit(textCommit);apply();if(tracksNutrition)markMealNeedsNutrition(book,s,row);validateCellChanges(book,inverse.cells);engine.invalidate(addresses.map(address=>`${s.id}:${address}`));if(tracksReview)queueNutritionReview(book,nutritionBefore,engine);}catch(e){return rollback(e);}
  const reviewChanged=reviewInverse&&patchDifference(reviewInverse,capturePatch(book,[reviewPath])).patch.length;
  const extraChanges=extraInverse?patchDifference(extraInverse,capturePatch(book,metadataPaths)).patch:[];
  if(!reviewChanged&&!extraChanges.length&&inverse.cells.every(change=>JSON.stringify(change.value)===JSON.stringify(s.cells[change.key]))){
    try{if(textCommit)retainCellTextCommit(textCommit);}catch(e){return rollback(e);}
    if(hadDraft){drawRowWindow?.(true,reuseRows);renderStatus();}
    return true;
  }
  const oldSheet={...s,cells:Object.fromEntries(inverse.cells.flatMap(change=>change.value?[[change.key,change.value]]:[]))},before={...book,sheets:book.sheets.map(sheet=>sheet===s?oldSheet:sheet),...(book.dropdownData?{dropdownData:{...book.dropdownData,sheets:book.dropdownData.sheets.map(sheet=>sheet===s?oldSheet:sheet)}}:{})};
  const paths=addresses.map(address=>[...sheetPath(s),'cells',address] as Patch['path']);
  const entry:History=reviewChanged||extraChanges.length?{patch:[...capturePatch(before,paths).patch,...(reviewChanged?reviewInverse.patch:[]),...extraChanges]}:inverse;
  try{pushNativeUndo(entry,textCommit);}catch(e){return rollback(e);}
  recordTableEdits(before,book,inverse.cells);
  const forward:History=reviewChanged||extraChanges.length?capturePatch(book,[...paths,...(reviewChanged?[reviewPath]:[]),...extraChanges.map(change=>change.path)]):{cells:addresses.map(address=>({sheet:s.id,key:address,value:clone(s.cells[address])}))};
  scopedChanges.push(capturePatch(book,[['tableActivity']]));
  displayedVersion++;
  changed('Edit cell',false,false,forward);
  drawRowWindow?.(true,reuseRows);groupManager?.refresh();renderStatus();
  if(reviewChanged&&!table?.rows.includes(row)&&book.foodCapture?.nutritionConflicts?.length)reviewNutritionChanges();
  return true;
}
function tablePath(t:ReturnType<typeof allTables>[number]):Patch['path']{
  const at=book.tables.findIndex(item=>item.id===t.id),dropdown=book.dropdownData?.tables.findIndex(item=>item.id===t.id)??-1;
  if(at<0&&dropdown<0)throw Error('This table no longer exists.');
  return at>=0?['tables',at]:['dropdownData','tables',dropdown];
}
function layoutHistory(entry:History):boolean{
  if(!('patch'in entry))return false;
  return entry.patch.every(({path})=>{
    if(['title','hypotheticalStyle','toolbarOrder','toolbarDividers','tableManagerSort','sheetTabGroups','sheetTabCollapsed'].includes(String(path[0])))return true;
    const offset=path[0]==='sheets'?2:path[0]==='dropdownData'&&path[1]==='sheets'?3:-1;
    if(offset<0||typeof path[offset-1]!=='number')return false;
    if(path[offset]==='groups'||path[offset]==='outlineView')return true;
    return ['rows','columns'].includes(String(path[offset]))&&typeof path[offset+1]==='number'&&['hidden','height','width','hypothetical','hypotheticalTables'].includes(String(path[offset+2]));
  });
}
function mutateMetadata(label:string,fn:()=>void,paths:Patch['path'][],reset=false,repaint=true,statusOnly=false):boolean{
  if(busy){flash('Wait for the current save or sync to finish.');return false;}
  const reviewPaths=paths.filter(path=>path[0]==='foodCapture'&&(path.length===1||path[1]==='foods'&&(path.length<=3||path[3]==='ingredient'||path[3]==='values'&&(path.length===4||['weight','amount','unit',...nutrients].includes(String(path[4]))))));
  const selectedDrafts=reviewPaths.every(path=>path[1]==='foods'&&typeof path[2]==='number')?new Set(reviewPaths.flatMap(path=>{
    const food=book.foodCapture?.foods[Number(path[2])];return food?[food.id]:[];
  })):undefined;
  const nutritionBefore=reviewPaths.length?captureNutritionReview(book,engine,selectedDrafts?{drafts:selectedDrafts}:'draft'):undefined;
  if(nutritionBefore&&(nutritionBefore.drafts.size||nutritionBefore.logged.size||book.foodCapture?.nutritionConflicts?.length)){
    const scope:Patch['path']=book.foodCapture?['foodCapture','nutritionConflicts']:['foodCapture'];
    if(!paths.some(path=>path.length<=scope.length&&path.every((part,index)=>part===scope[index])))paths=[...paths,scope];
  }
  const before=capturePatch(book,paths);
  try{
    fn();
    if(paths.some(path=>{const at=path[0]==='sheets'?2:path[0]==='dropdownData'&&path[1]==='sheets'?3:-1;return at>0&&['groups','columns','rows','outlineView'].includes(String(path[at]));}))validateGridColumnLayout?.();
    if(nutritionBefore&&(nutritionBefore.drafts.size||nutritionBefore.logged.size||book.foodCapture?.nutritionConflicts?.length))queueNutritionReview(book,nutritionBefore,engine);
  }catch(e){if(patchDifference(before,capturePatch(book,paths)).patch.length){book=applyUndo(book,before).book;engine=new Engine(book);}flash(e);render();return false;}
  const inverse=patchDifference(before,capturePatch(book,paths));
  if(!inverse.patch.length)return true;
  if(inverse.patch.some(({path})=>path[0]==='foodCapture'&&(path.length===1||['foods','restaurants','loggedDetails','ingredientDetails','ingredientEdits','photos','builder','ingredients','conversions'].includes(String(path[1]))||path[1]==='ingredientNutrition'&&(path.length===2||path[2]==='builder'))))nutritionSourceVersion++;
  const forward=capturePatch(book,inverse.patch.map(p=>p.path));
  pushNativeUndo(inverse);
  if(!reset&&inverse.patch.some(({path})=>{
    const at=path[0]==='sheets'?2:path[0]==='dropdownData'&&path[1]==='sheets'?3:-1;
    return at>0&&(path[at]==='groups'&&path[at+2]!=='collapsed'||path[at]==='rows'&&['hypothetical','hypotheticalTables'].includes(String(path[at+2])));
  }))reset=!engine.rebindLayout(book);
  if(reset)displayedVersion++;
  changed(label,reset,false,forward);
  if(statusOnly){panelMetadataGeneration=generation;renderSaveStatus();}
  else if(repaint)render();else{renderStatus();refreshSelection(false);groupManager?.refresh();}
  return true;
}
function changed(label: string,reset=true,quiet=false,forward?:History): void {
  const preservedStatus=quiet?status:undefined;
  book.revision++; generation++; if(reset)engine = new Engine(book);
  if(store?.connectionError||memoryRecoveryActive)scheduleMemoryRecovery();
  if(forward){
    scopedChanges.push(forward);
    if('patch'in forward&&forward.patch.some(change=>change.path[0]==='schema'))fullSaveRequired=true;
  }else fullSaveRequired=true;
  if(!quiet){error='';status = 'Unsaved changes - saving locally...';}
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { void flush(label,preservedStatus); },350);
}
async function flush(label = 'Edit workbook',preservedStatus?:string,nutritionSession?:NutritionBookSession,inlineError=false): Promise<void> {
  const source=nutritionSession??captureNutritionSession();
  clearTimeout(saveTimer);
  const attempt = saving.then(async () => {
    assertNutritionSession(source,true);
    if(incomingPublicationFailed)throw Error('Autosave is paused because accepted updates were saved but could not be displayed safely. The accepted workbook has not been replaced.');
    try{await ensurePrimaryCapture(source);}
    catch(cause){status='NOT SAVED - download a backup';void preserveRetainedMemory();throw cause;}
    if (savedGeneration === generation && state) return;
    await navigationSaving;
    assertNutritionSession(source);
    const snapshot = book, revision=book.revision,g = generation,undoHistory=clone(currentUndoHistory()),records=scopedChanges.splice(0),photos=[...pendingPhotoBlobs.values()],full=fullSaveRequired||!state;
    fullSaveRequired=false;
    if(preservedStatus===undefined)status = 'Saving locally...';
    if(panelMetadataGeneration===generation)renderSaveStatus();else renderStatus();
    try {
      if(!full&&!records.length&&!photos.length){
        const epoch=undoHistoryEpoch,version=state.version;
        const next=await store.saveUndoNavigation(snapshot.id,version,undoHistory.navigationVersion??0,undoHistory);
        if(epoch!==undoHistoryEpoch||book.id!==snapshot.id)return;
        undoNavigationVersion=next;savedGeneration=g;
        status=g!==generation?'Unsaved changes - saving locally...':state.sync?`Saved locally - ${state.pending.length} pending changes`:preservedStatus??'Saved in this browser — local only (not synced)';
        return;
      }
      if(full){
        state=await store.save(snapshot,state?.version??0,label,false,undefined,{undoHistory,photos});compactionWrites=0;
      }else{
        const receipt=await store.saveChanges(snapshot.id,revision,state.version,label,records,undoHistory,photos,{waitForIndependentRecovery:false});
        let saved=state.book;for(const record of records)saved=applyUndo(saved,record).book;
        saved={...saved,revision};state={...state,...receipt,book:saved};
        compactionWrites++;
        if(!compactionTimer)compactionTimer=setTimeout(()=>{compactionTimer=undefined;void compactSavedChanges();},10000);
        if(compactionWrites>=32)void compactSavedChanges();
      }
      navigationError=undefined;
      for(const photo of photos)if(pendingPhotoBlobs.get(photo.id)===photo)pendingPhotoBlobs.delete(photo.id);
      savedGeneration = g;
      if(store.connectionError)void preserveRetainedMemory();else if(g===generation)memoryRecoveryActive=false;
      status = g!==generation?'Unsaved changes - saving locally...':state.sync ? `Saved locally - ${pendingContentCount(state)} pending changes` : preservedStatus??'Saved in this browser — local only (not synced)';
      channel?.postMessage({version:state.version});
      schedulePrivateSync();
    } catch(e) {
      if(e instanceof MissingLocalDatabaseError&&e===store.connectionError){
        try{
          await ensurePrimaryCapture(source);
          if(savedGeneration===generation)return;
          throw Error('Primary storage was recovered, but newer edits still need saving. The recovered receipt did not acknowledge those newer edits.');
        }catch(recoveryFailure){
          scopedChanges.unshift(...records);fullSaveRequired=true;status='NOT SAVED - download a backup';
          void preserveRetainedMemory();if(!inlineError)flash(recoveryFailure);throw recoveryFailure;
        }
      }
      scopedChanges.unshift(...records);fullSaveRequired||=full;status = 'NOT SAVED - download a backup';void preserveRetainedMemory();if(!inlineError)flash(e); throw e;
    }
    finally { if(panelMetadataGeneration===generation&&!error)renderSaveStatus();else renderStatus(); }
  });
  // Keep the shared queue usable; converter callers await the rejecting attempt and report it inline.
  saving=attempt.catch(e=>{if(!inlineError)flash(e);});
  await (inlineError?attempt:saving);
}
async function compactSavedChanges():Promise<void>{
  saving=saving.then(async()=>{
    if(incomingPublicationFailed||!state||!compactionWrites)return;
    try{await store.compact(state.version);compactionWrites=0;}
    catch(e){
      const unsaved=savedGeneration<generation,review=unsaved?visibleConverterError(e):undefined;
      status=unsaved?'NOT SAVED - download a backup; recovery compaction needs retry':'Changes saved; recovery compaction needs retry';
      if(review?.hasAttribute('data-convert-save-error'))renderSaveStatus();
      else flash(e);
    }
  });
  await saving;
}
let privateSyncTimer:ReturnType<typeof setTimeout>|undefined;
let privateSyncDue=0;
let privateSyncConflict=false;
let privateSyncFlight:Promise<void>|undefined;
let websiteUpdateRequested=false;
let preservedSyncConflict:SyncConflict|undefined;
let comparisonActive=false;
let rememberPrivateSync=false;
let privateCredentialReadError='';
let privateCopyOpen=false;
let privateReplacementUnconfirmed=false;
let privateSyncFailures=0,privateSyncRetryAt=0;
let syncMissingPhotos:string[]=[],syncPhotoCheckKey='',syncPhotoCheckError='';
function refreshSyncPhotoWarning():void{
  if(!state?.sync){syncMissingPhotos=[];syncPhotoCheckKey='';syncPhotoCheckError='';return;}
  const key=JSON.stringify([book.id,generation,state.version,pendingPhotoBlobs.size]);
  if(syncPhotoCheckKey===key)return;
  syncPhotoCheckKey=key;
  void store.missingPhotoIds(book,[...pendingPhotoBlobs.values()]).then(missing=>{
    if(syncPhotoCheckKey!==key)return;
    syncMissingPhotos=missing;syncPhotoCheckError='';renderSaveStatus();
  }).catch(cause=>{
    if(syncPhotoCheckKey!==key)return;
    syncPhotoCheckError=`Photo availability could not be checked: ${cause instanceof Error?cause.message:String(cause)}`;renderSaveStatus();
  });
}
async function openSyncPhotoWarning():Promise<void>{
  if(busy||privateSyncFlight||comparisonActive){flash('Wait for the current sync or comparison before reviewing missing photos.');return;}
  const capturedBook=book.id,capturedGeneration=generation,connection=JSON.stringify(state.sync);
  const unchanged=()=>{if(book.id!==capturedBook||generation!==capturedGeneration||JSON.stringify(state.sync)!==connection)throw Error('The workbook or sync connection changed. Reopen the missing-photo warning before continuing.');};
  const d=dialog('Missing photos for sync','<p data-photo-summary role="status">Checking photo originals on this device...</p><p>Workbook data and photo references can sync without these local image files. Available originals are retained. Nothing is deleted from the private photo gallery; this does not upload missing image bytes or resolve workbook conflicts.</p><div data-missing-photo-table></div><p data-photo-error role="alert" hidden></p><div class="button-row treatment-footer"><label class="inline"><input type="checkbox" data-sync-without-photos checked>Sync without these photos</label><button type="button" class="primary" data-photo-sync disabled>Sync</button><button type="button" data-photo-pause>Pause</button></div>');
  const check=d.querySelector<HTMLInputElement>('[data-sync-without-photos]')!,sync=d.querySelector<HTMLButtonElement>('[data-photo-sync]')!,pause=d.querySelector<HTMLButtonElement>('[data-photo-pause]')!,failure=d.querySelector<HTMLElement>('[data-photo-error]')!;
  let loading=true,running=false,missing:string[]=[];
  const fail=(cause:unknown)=>{failure.hidden=false;failure.textContent=cause instanceof Error?cause.message:String(cause);};
  const enabled=()=>{sync.disabled=loading||running||!state.sync||!token||missing.length>0&&!check.checked;pause.disabled=running;check.disabled=running;d.querySelector<HTMLButtonElement>('.close')!.disabled=running;};
  check.onchange=enabled;
  const run=async(action:()=>Promise<void>)=>{
    if(running)return;running=true;enabled();failure.hidden=true;
    try{unchanged();await action();}catch(cause){fail(cause);}
    finally{running=false;enabled();}
  };
  pause.onclick=()=>void run(async()=>{
    clearTimeout(privateSyncTimer);await navigationSaving;await flush();
    unchanged();if(savedGeneration!==generation)throw Error('Save local edits before pausing sync.');
    await updateSyncMetadata({paused:true});status='Saved locally — sync paused';renderStatus();d.close();
  });
  sync.onclick=()=>void run(async()=>{
    if(!check.checked&&missing.length)throw Error('Check Sync without these photos or choose Pause.');
    unchanged();d.close();
    if(state.syncReview||privateSyncConflict||state.syncDraftLogRefusal)await recheckPausedSync();
    else await manualSave();
  });
  d.addEventListener('cancel',event=>{if(running)event.preventDefault();});
  try{
    missing=await store.missingPhotoIds(book,[...pendingPhotoBlobs.values()]);unchanged();
    if(!d.isConnected)return;
    syncMissingPhotos=missing;syncPhotoCheckError='';
    d.querySelector<HTMLElement>('[data-photo-summary]')!.textContent=`${missing.length} missing photo${missing.length===1?'':'s'} on this device. A photo used by several foods is listed for each use.`;
    renderTablePreview(d.querySelector<HTMLElement>('[data-missing-photo-table]')!,{
      label:'Missing photos',rowHeader:false,columns:[{label:'Date'},{label:'Source'},{label:'Food'},{label:'Photo'}],
      rows:missingPhotoRows(book,missing).map(row=>({key:row.id,cells:[row.date===undefined?'Not recorded':excelDateText(row.date)??'Not recorded',row.source,row.food,row.name===row.id?row.id:`${row.name} (${row.id})`].map(text=>{const cell=document.createElement('td');cell.textContent=text;cell.title=text;return cell;})})),
    });
    loading=false;
  }catch(cause){fail(cause);return;}
  finally{enabled();renderSaveStatus();}
}
let privateSyncError:string|undefined;
async function rejectPrivateCredential(config:SyncConfig,credential:string):Promise<void>{
  if(!sameGitHubDestination(state.sync,config)||token!==credential)return;
  token='';nutritionTemplateConnection.replace();rememberPrivateSync=false;clearTimeout(privateSyncTimer);
  await store.forgetSyncToken(config,credential);
}
function schedulePrivateSync(delay=2000):void{
  clearTimeout(privateSyncTimer);
  if(websiteUpdateRequested||incomingPublicationFailed||store?.connectionError||privateReplacementUnconfirmed||!state?.sync||legacyPrivateSync()||state.syncPaused||state.syncReview||state.syncDraftLogRefusal||!token||privateSyncConflict||comparisonActive||privateCopyOpen||privateSyncFlight||!navigator.onLine){privateSyncDue=0;return;}
  const due=Math.max(privateSyncRetryAt,Date.now()+(delay===0?0:hasPendingContent(state)?delay:Math.max(delay,10000)));
  privateSyncDue=Math.max(privateSyncRetryAt,privateSyncDue?Math.min(privateSyncDue,due):due);
  privateSyncTimer=setTimeout(()=>{
    privateSyncDue=0;
    if(document.visibilityState!=='visible'||busy||comparisonActive){schedulePrivateSync();return;}
    void manualSave(true);
  },Math.max(0,privateSyncDue-Date.now()));
}
async function updateSyncMetadata(change:Parameters<Store['syncMetadata']>[1]):Promise<void>{
  const connection=JSON.stringify(state.sync);
  const operation=saving.then(async()=>{
    if(JSON.stringify(state.sync)!==connection)throw Error('Sync destination changed. The previous response was not applied.');
    const metadata=await store.syncMetadata(state.version,change);state={...state,...metadata};
  });
  saving=operation.catch(()=>{});await operation;
}
function incomingSyncBlocked():boolean{
  const active=document.activeElement;
  return busy||!!cookingPanel?.hasDraft()||
    active instanceof HTMLElement&&active.isContentEditable&&!!cookingPanel?.element.contains(active)||draft!==undefined||!!touchCell||!!appendDraft||!!colorPicker?.pending||!!resizing||!!movingRows||!!movingColumns||!!selectionPaintFrame||!!document.querySelector('dialog[open],.cell-dropdown')||
    (active instanceof HTMLInputElement||active instanceof HTMLTextAreaElement||active instanceof HTMLElement&&active.isContentEditable)&&active!==document.querySelector('#formula')&&root.contains(active)&&!((active instanceof HTMLInputElement||active instanceof HTMLTextAreaElement)&&isClosedDropdownField(active))&&!mealPanel?.incomingEditor(active);
}
function lockIncomingPublication(input?:HTMLElement):()=>void{
  const wasInert=root.inert;
  if(!input||wasInert||!root.contains(input)){
    root.inert=true;return()=>{root.inert=wasInert;};
  }
  const field=input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement?input:undefined;
  const wasReadOnly=field?.readOnly,checkbox=field?.type==='checkbox',inert:{element:HTMLElement;previous:boolean}[]=[];
  const blockNavigation=(event:Event)=>{
    if(event instanceof KeyboardEvent&&(event.isComposing||event.keyCode===229))return;
    if(checkbox&&event.type==='click'||'key'in event&&typeof event.key==='string'&&(['Enter','Escape','Tab'].includes(event.key)||checkbox&&[' ','Spacebar'].includes(event.key))){event.preventDefault();event.stopImmediatePropagation();}
  };
  input.addEventListener('keydown',blockNavigation,{capture:true});
  if(checkbox)input.addEventListener('click',blockNavigation,{capture:true});
  if(field)field.readOnly=true;
  // Making a focused editor's ancestor inert would blur it and fire change handlers.
  for(let branch:HTMLElement=input;branch!==root&&branch.parentElement;branch=branch.parentElement){
    for(const sibling of branch.parentElement.children)if(sibling!==branch&&sibling instanceof HTMLElement){
      inert.push({element:sibling,previous:sibling.inert});sibling.inert=true;
    }
  }
  return()=>{input.removeEventListener('keydown',blockNavigation,{capture:true});if(checkbox)input.removeEventListener('click',blockNavigation,{capture:true});for(const entry of inert)entry.element.inert=entry.previous;if(field&&wasReadOnly!==undefined)field.readOnly=wasReadOnly;};
}
class IncomingSyncViewError extends Error {}
interface DraftLoggingCopy{label:string;state:LocalState;history:UndoHistory;photos:PhotoBlob[];checkpoint?:string}
let pausedDraftLogging:{message:string;copies:DraftLoggingCopy[];warnings:string[];preserving:boolean}|undefined;
function currentDraftLoggingCopy(label:string):DraftLoggingCopy{
  return{label,state:{...state,book},history:{...currentUndoHistory(),undo:[...undo],redo:[...redo]},photos:[...pendingPhotoBlobs.values()]};
}
function openDraftLoggingRecovery():void{
  const paused=pausedDraftLogging;if(!paused)return;
  dialog('Logging recovery',`<p>${esc(paused.message)}</p><p>Editing, autosave and sync are paused. Keep this tab open to retain unsaved work.</p><div class="menu">${paused.copies.map((copy,index)=>`<button type="button" data-logging-copy="${index}">Download ${esc(copy.label.toLowerCase())}</button>`).join('')}</div><p data-logging-preservation-status role="status">${esc(paused.preserving?'Preserving exact workbook checkpoints...':paused.warnings.join(' ')||'Exact workbook checkpoints retained locally.')}</p><p data-logging-recovery-status role="status"></p><p class="muted">Original Excel files and in-memory Undo/Redo are not included in downloads. Checkpoints do not include pending photo bytes.</p>`,surface=>{
    for(const button of surface.querySelectorAll<HTMLButtonElement>('[data-logging-copy]'))button.onclick=async()=>{
      const copy=paused.copies[Number(button.dataset.loggingCopy)],notice=surface.querySelector<HTMLElement>('[data-logging-recovery-status]')!;
      button.disabled=true;notice.textContent='Preparing exact native backup...';
      try{
        const backup=await store.backup(copy.state,copy.photos,{exact:true,omitOriginals:true});
        const save=()=>{
          try{download(`fnt-logging-copy-${Number(button.dataset.loggingCopy)+1}-v${copy.state.version}-${new Date().toISOString().slice(0,10)}.fnt.json`,stringifyArchive(backup));return true;}
          catch(error){notice.textContent=`Backup download failed: ${error instanceof Error?error.message:String(error)}. The captured copy remains in this paused tab.`;return false;}
        };
        if(backup.missingPhotos?.length){
          const warning=document.createElement('p'),confirm=document.createElement('button');
          warning.textContent=`${backup.missingPhotos.length} referenced photo originals are unavailable. This copy retains their references, not their missing bytes. Retrieve those originals from a complete private gallery or backup before relying on this copy.`;
          confirm.type='button';confirm.textContent='Download incomplete backup';
          confirm.onclick=()=>{if(save()){confirm.remove();warning.remove();notice.textContent='Incomplete backup download requested; missing originals are still required.';}};
          notice.replaceChildren(warning,confirm);
        }else if(save())notice.textContent='Exact backup download requested. Verify that the file was saved before closing this tab.';
      }catch(error){notice.textContent=`Backup failed: ${error instanceof Error?error.message:String(error)}. The captured copy remains in this paused tab.`;}
      finally{button.disabled=false;}
    };
  });
}
function showDraftLoggingRecovery():void{
  try{openDraftLoggingRecovery();}
  catch(error){
    const message=`Logging recovery display failed: ${error instanceof Error?error.message:String(error)}. Captured copies remain in this paused tab.`;
    pausedDraftLogging?.warnings.push(message);
    const action=document.querySelector<HTMLButtonElement>('[data-open-logging-recovery]');
    if(action){action.textContent='Logging recovery display failed - retry';action.title=message;action.setAttribute('aria-label',message);}
  }
}
async function pauseDraftLogging(error:DraftLogSavedButUnpublished,before:DraftLoggingCopy):Promise<void>{
  incomingPublicationFailed=true;busy=true;root.inert=true;
  clearTimeout(saveTimer);clearTimeout(privateSyncTimer);privateSyncDue=0;clearTimeout(compactionTimer);compactionTimer=undefined;
  const copies=[before,currentDraftLoggingCopy('Live view after logging failure'),{label:'Saved logging snapshot',state:error.saved,history:{undo:[],redo:[]},photos:[]} satisfies DraftLoggingCopy];
  const paused:NonNullable<typeof pausedDraftLogging>={message:error.message,copies,warnings:[],preserving:true};pausedDraftLogging=paused;
  try{paused.copies=clone(copies);}
  catch(failure){paused.warnings.push(`Snapshot cloning failed: ${failure instanceof Error?failure.message:String(failure)}. Original captured references are retained in this paused tab; do not close it before exact preservation succeeds.`);}
  status='Draft logging saved locally - editing and autosave paused';
  try{
    let action=document.querySelector<HTMLButtonElement>('[data-open-logging-recovery]');
    if(!action){
      action=document.createElement('button');action.type='button';action.className='publication-recovery-action';action.dataset.openLoggingRecovery='';
      action.textContent='Open logging recovery';action.onclick=showDraftLoggingRecovery;document.body.append(action);
    }
    showDraftLoggingRecovery();
  }catch(failure){paused.warnings.push(`Recovery controls failed: ${failure instanceof Error?failure.message:String(failure)}. Captured copies remain in this paused tab; exact checkpoint preservation will still be attempted.`);}
  try{
    const current=await store.load();
    if(current)paused.copies.push({label:'Current stored snapshot',state:clone(current),history:{undo:[],redo:[]},photos:[]});
    else paused.warnings.push('The current stored workbook could not be found; the other captured copies remain available.');
  }catch(failure){paused.warnings.push(`Reading the current stored copy failed: ${failure instanceof Error?failure.message:String(failure)}.`);}
  for(const copy of paused.copies){
    try{await store.checkpoint('Paused logging: '+copy.label,copy.state.book,[],true);copy.checkpoint='retained';}
    catch(failure){copy.checkpoint='failed';paused.warnings.push(`${copy.label} checkpoint failed: ${failure instanceof Error?failure.message:String(failure)}. Download its exact backup before closing this tab.`);}
  }
  paused.preserving=false;
  const surface=document.querySelector<HTMLDialogElement>('dialog[aria-label="Logging recovery"]'),notice=surface?.querySelector<HTMLElement>('[data-logging-preservation-status]');
  if(notice)notice.textContent=paused.warnings.join(' ')||'Exact workbook checkpoints retained locally. Reopen logging recovery to include the latest stored snapshot.';
}
async function logDraftFoods(ids:readonly string[],target:()=>NutritionTarget|undefined):Promise<DraftLogOutcome>{
  if(!ids.length||new Set(ids).size!==ids.length)throw Error('Select at least one distinct Draft to log.');
  if(busy||incomingPublicationFailed||comparisonActive||privateCopyOpen)throw Error('Finish the current operation before logging Drafts.');
  const requestedBook=book.id,wanted=new Set(ids);
  const fallback=book.foodCapture?.foods.some(food=>wanted.has(food.id)&&!food.loggingTarget&&!draftLogReceipt(book,food.id))?target():undefined;
  if(!commitDraft()||mealPanel?.commit()===false)throw Error('Finish the current edit before logging Drafts.');
  if(busy||incomingPublicationFailed||comparisonActive||privateCopyOpen||book.id!==requestedBook)throw Error('The workbook or active operation changed. Review Outstanding before logging.');
  clearTimeout(privateSyncTimer);privateSyncDue=0;clearTimeout(compactionTimer);compactionTimer=undefined;
  // Incoming publication rechecks this lock and the source version; network requests need not drain.
  busy=true;const wasInert=root.inert,release=lockIncomingPublication();
  try{
    renderStatus();await navigationSaving;await flush('Save Draft edits before logging');
    if(savedGeneration!==generation||pendingPhotoBlobs.size||navigationError)throw Error('Save all local edits, photos and navigation before logging Drafts. No prepared logging result was published.');
    const operation=saving.then(async()=>{
      await navigationSaving;
      if(incomingPublicationFailed||book.id!==requestedBook||savedGeneration!==generation||pendingPhotoBlobs.size||navigationError)throw Error('The local logging source changed. Save and review Outstanding before retrying.');
      const outcome:DraftLogOutcome={logged:[],issues:[],alreadyLogged:[]},review=reviewDraftLogging(book,fallback,wanted,createFoodCaptureContext(book,engine));
      const byId=new Map(review.map(item=>[item.id,item])),groups=new Map<string,{date:number;target:NutritionTarget;ids:string[]}>();
      for(const id of ids){
        const item=byId.get(id);
        if(!item){outcome.issues.push({id,name:'Removed Draft',message:'This Draft was removed. Refresh Outstanding before retrying.'});continue;}
        if(item.state==='logged'){outcome.alreadyLogged.push({id,name:item.name,receipt:item.receipt});continue;}
        if(item.state==='needs-attention'){outcome.issues.push({id,name:item.name,message:item.issue});continue;}
        const key=JSON.stringify([item.date,item.target.table]),group=groups.get(key)??{date:item.date,target:item.target,ids:[]};
        group.ids.push(id);groups.set(key,group);
      }
      const batches=[...groups.values()].sort((a,b)=>a.date-b.date||a.target.table.localeCompare(b.target.table));
      for(const [index,group]of batches.entries()){
        status='Preparing Draft logging locally...';renderSaveStatus();
        let before=currentDraftLoggingCopy('Local view before logging display'),incrementalSave=false;
        try{
          await ensurePrimaryCapture(captureNutritionSession());
          const result=await publishDraftLogGroup({
            current:()=>({book,engine,version:state.version,generation,undoHistory:currentUndoHistory()}),
            prepare:prepareDraftLogWithWorker,
            save:async(next,expected,label,history)=>{
              status='Saving Draft logging locally...';renderSaveStatus();
              if(next.schema!==book.schema)return store.save(next,expected,label,false,undefined,{undoHistory:history});
              const inverse=history.undo.at(-1);
              if(!inverse||!('patch'in inverse))throw Error('Draft logging is missing its structural Undo changes. Nothing was saved.');
              const forward=capturePatch(next,inverse.patch.map(change=>change.path));
              const saved=await store.saveChanges(next.id,next.revision,expected,label,[forward],history);
              incrementalSave=true;
              return{...state,...saved,book:next};
            },
            adopt:(_next,saved,history)=>{
              before=currentDraftLoggingCopy('Local view before logging display');
              const previous=sheet(),focus={row:previous.rows[selected.r]?.id,column:previous.columns[selected.c]?.id,anchorRow:previous.rows[anchor.r]?.id,anchorColumn:previous.columns[anchor.c]?.id};
              const restoreIncomingEditor=document.activeElement instanceof HTMLElement?mealPanel?.incomingEditor(document.activeElement):undefined;
              state=saved;book=clone(saved.book);
              installUndoHistory(history);
              generation++;savedGeneration=generation;scopedChanges=[];fullSaveRequired=false;
              if(incrementalSave){
                compactionWrites++;
                if(!compactionTimer)compactionTimer=setTimeout(()=>{compactionTimer=undefined;void compactSavedChanges();},10000);
                if(compactionWrites>=32)void compactSavedChanges();
              }else compactionWrites=0;
              engine=new Engine(book);displayedVersion++;
              const current=allSheets(book).find(s=>s.id===sheetId);
              if(!current)throw Error('The saved workbook no longer contains the active sheet.');
              selected={r:Math.max(0,current.rows.findIndex(row=>row.id===focus.row)),c:Math.max(0,current.columns.findIndex(column=>column.id===focus.column))};
              anchor={r:Math.max(0,current.rows.findIndex(row=>row.id===focus.anchorRow)),c:Math.max(0,current.columns.findIndex(column=>column.id===focus.anchorColumn))};
              status=state.sync?`Saved locally - ${pendingContentCount(state)} pending changes`:'Saved in this browser — local only (not synced)';error='';
              render({preserveViewport:true,preserveWorkbook:true});restoreIncomingEditor?.();groupManager?.refresh();
              channel?.postMessage({version:state.version});
            },
          },group.ids,group);
          outcome.logged.push(...result.logged);outcome.alreadyLogged.push(...result.alreadyLogged);outcome.issues.push(...result.issues);
        }catch(failure){
          if(failure instanceof DraftLogSavedButUnpublished){await pauseDraftLogging(failure,before);throw failure;}
          const message=failure instanceof Error?failure.message:String(failure);
          for(const [remainingIndex,remaining]of batches.slice(index).entries())for(const id of remaining.ids){
            const item=byId.get(id);if(!item)throw Error('The reviewed Draft identity is missing.');
            outcome.issues.push({id,name:item.name,message:remainingIndex?'Not attempted after the preceding logging failure: '+message:message});
          }
          status='Draft logging stopped - unlogged foods retained';
          outcome.failure=failure;break;
        }
      }
      return outcome;
    });
    saving=operation.then(()=>{},()=>{});return await operation;
  }finally{
    release();root.inert=incomingPublicationFailed||wasInert;busy=incomingPublicationFailed;
    if(!incomingPublicationFailed){renderStatus();mealPanel?.refresh();schedulePrivateSync();}
  }
}
function revealGridCell(s:Sheet,rowId:string,columnId:string,label:string,repaint=true):boolean{
  const row=s.rows.find(row=>row.id===rowId),column=s.columns.find(column=>column.id===columnId);
  if(!row||!column)throw Error('The destination row or column is no longer available.');
  const hidden=s.groups.filter(group=>group.collapsed&&outlineMembers(group,s.groups).includes(group.axis==='row'?rowId:columnId)&&(!group.table||groupContainsCell(book,s,group,rowId,columnId)));
  return !row.hidden&&!column.hidden&&!hidden.length||mutateMetadata(label,()=>{
    if(row.hidden)row.hidden=false;
    if(column.hidden)column.hidden=false;
    for(const group of hidden)group.collapsed=false;
  },[[...sheetPath(s),'rows',s.rows.indexOf(row),'hidden'],[...sheetPath(s),'columns',s.columns.indexOf(column),'hidden'],...hidden.map(group=>[...sheetPath(s),'groups',s.groups.indexOf(group),'collapsed'])],false,repaint);
}
function viewLoggedDraft(receipt:DraftLogReceipt):void{
  if(busy||incomingPublicationFailed)throw Error('Finish the current operation before viewing a logged entry.');
  if(!commitDraft()||mealPanel?.commit()===false)return;
  const table=allTables(book).find(table=>table.id===receipt.target.table),destination=book.sheets.find(sheet=>sheet.id===table?.sheet);
  if(!table||!destination||!table.rows.includes(receipt.target.row)||!destination.rows.some(row=>row.id===receipt.target.row))throw Error('The historical logged row is no longer available. Its receipt has been retained.');
  const column=table.columns.find(field=>field.id===destination.mealLog?.fields.food)?.column??table.columns[0].column;
  if(!revealGridCell(destination,receipt.target.row,column,'Reveal logged entry',false))return;
  const rowIndex=destination.rows.findIndex(row=>row.id===receipt.target.row),bounds=tableHeaderBounds(destination,table,'row',rowIndex);
  if(!bounds)throw Error('The historical logged row is outside its table. Its receipt has been retained.');
  if(!closeMealLog(false))return;
  rememberView();sheetId=destination.id;referenceId=undefined;workbookView=undefined;
  tableSelectionMode=true;tableSelectionTarget=table.id;selectionScope=table.id;
  selected={r:bounds.r2,c:bounds.c2};anchor={r:bounds.r1,c:bounds.c1};selectionKind='rows';extraSelections=[];
  page=Math.floor(rowIndex/60);scrollTarget={row:rowIndex,contextRows:0,align:'nearest'};
  render({preserveViewport:true});root.querySelector<HTMLElement>('#grid-scroll')?.focus({preventScroll:true});
}
async function receiveIncomingSync(base:Workbook,result:SyncResult,config:SyncConfig,credential:string,submittedComparison=false):Promise<void>{
  const valid=()=>!legacyPrivateSync()&&token===credential&&JSON.stringify(state.sync)===JSON.stringify(config)&&!state.syncReview&&!privateCopyOpen&&(!comparisonActive||submittedComparison);
  for(let attempt=0;attempt<5;attempt++){
    while(incomingSyncBlocked()){
      if(!valid())throw new SyncPaused('Incoming sync paused. Local edits and the remote copy are retained.');
      status='Remote updates ready - finish the current edit to apply';renderStatus();
      await new Promise(resolve=>setTimeout(resolve,200));
    }
    if(!valid())throw new SyncPaused('Incoming sync paused. Local edits and the remote copy are retained.');
    await flush();
    if(savedGeneration!==generation||pendingPhotoBlobs.size)throw Error('Incoming sync could not save all local edits and photos. Updates were not applied; retry the local save first.');
    const before=clone(book),g=generation,merged=await mergeForSync(base,before,result.remote!);
    if(merged.conflicts.length){
      const conflict=new SyncConflict(merged.remote,result.sha,result.originals??[],merged.local,base,result.remote,merged.conflicts,merged.draftLogRefusal);
      conflict.confirmed=result;throw conflict;
    }
    const reviewed=await runSyncCodec({kind:'nutrition',before,after:merged.local},{snapshots:true}) as {book:Workbook;changed:boolean};
    const history=await runSyncCodec({kind:'history',before,after:reviewed.book,history:clone(currentUndoHistory())},{snapshots:true}) as UndoHistory;
    if(g!==generation||incomingSyncBlocked())continue;
    let applied=false;
    const operation=saving.then(async()=>{
      await navigationSaving;
      if(g!==generation||pendingPhotoBlobs.size||incomingSyncBlocked()||!valid())return;
      const active=document.activeElement,input=active instanceof HTMLElement?active:undefined;
      rememberView();
      const incoming=reviewed.book,wasBusy=busy,wasInert=root.inert;
      incoming.revision=Math.max(before.revision,incoming.revision)+1;
      let restoreIncomingEditor:((publish?:boolean)=>void)|undefined,unlockPublication:(()=>void)|undefined,unlocked=false,editorReleased=false;
      const finishPublication=(publish=false)=>{
        if(!unlocked){unlocked=true;unlockPublication?.();}
        root.inert=incomingPublicationFailed||wasInert;busy=incomingPublicationFailed||wasBusy;
        if(!editorReleased){editorReleased=true;restoreIncomingEditor?.(publish);}
      };
      try{
        restoreIncomingEditor=input?mealPanel?.incomingEditor(input,true):undefined;
        busy=true;
        unlockPublication=lockIncomingPublication(restoreIncomingEditor?input:undefined);
        renderStatus();
        const accepted=await store.acceptSync(state.version,config,result,incoming,history,reviewed.changed?{pendingLabel:'Review incoming nutrition changes'}:undefined);
        applied=true;
        state=accepted;book=clone(accepted.book);
        generation++;savedGeneration=generation;compactionWrites=0;
        installUndoHistory(history);
        engine=new Engine(book);displayedVersion++;
        if(!allSheets(book).some(sheet=>sheet.id===sheetId)){sheetId=book.sheets[0].id;referenceId=undefined;}
        restoreView();render({preserveViewport:true});groupManager?.refresh();
        channel?.postMessage({version:state.version});
        finishPublication(true);
      }catch(error){
        if(applied){
          incomingPublicationFailed=true;status='Incoming updates saved locally - editing and autosave paused';
          throw new IncomingSyncViewError('Incoming updates were saved locally, but refreshing the view failed. The saved updates were not rolled back. Editing and autosave are paused; preserve any unsaved work before reopening this page.',{cause:error});
        }
        throw error;
      }finally{finishPublication();renderStatus();}
    });
    saving=operation.catch(()=>{});await operation;
    if(applied)return;
  }
  throw Error('Local edits continued during incoming sync. Changes retained; automatic sync will retry.');
}
async function manualSave(automatic=false,progress?:(message:string,completed:number,total:number)=>void): Promise<void> {
  if(websiteUpdateRequested)return;
  if(privateReplacementUnconfirmed){if(!automatic)flash('Automatic sync remains paused after explicit GitHub replacement. Confirm local saving and reconnect deliberately before resuming; independent backups remain available.');return;}
  if(automatic&&(!state?.sync||legacyPrivateSync()||state.syncPaused||state.syncReview||!token||!navigator.onLine||privateSyncConflict||comparisonActive)){schedulePrivateSync();return;}
  if(busy){flash('Wait for the current save or sync to finish.');return;}
  if(!automatic&&!commitDraft())return;
  if(!automatic&&mealPanel?.tableMode)try{if(!mealPanel.commit())return;}catch(error){flash(error);return;}
  if(privateSyncFlight){await privateSyncFlight;return;}
  if(state.syncReview||state.syncDraftLogRefusal||privateSyncConflict||comparisonActive&&!progress){
    if(!automatic){await flush();status='Saved locally — sync paused';renderStatus();}
    return;
  }
  const run=async()=>{
  const connection=state.sync,credentialAtStart=token;
  try {
    await navigationSaving;
    if(navigationError)generation++;
    await flush(automatic?'Autosave':'Manual save');
    if(savedGeneration!==generation)return;
    await store.checkAvailability();
    if(!state.sync){
      if(!automatic){
        status='Saving recovery checkpoint...';renderStatus();await store.checkpoint('Manual save',book);
        status=generation!==savedGeneration?'Unsaved changes - saving locally...':'Saved locally + recovery checkpoint';
      }
      return;
    }
    if(legacyPrivateSync()){if(!automatic){status='Saved locally - move private sync to fnt-data.json';openSync();}return;}
    if(!token){if(!automatic)openSync();return;}
    if(!automatic&&state.syncPaused)await updateSyncMetadata({paused:false});
    const captured={...state,pending:[...state.pending]},config=state.sync,credential=token;
    status='Checking private GitHub revision...';if(automatic)renderSaveStatus();else renderStatus();
    await store.assertVersion(captured.version);
    progress?.('Checking private GitHub revision...',0,2);
    const originals=hasPendingContent(captured)?await store.originals():[],base=await store.syncBase(config,captured.remoteSha),attempt=await store.syncAttempt(config);
    const result=await syncGitHub(captured,credential,fetch,originals,{base,attempt,loadOriginals:()=>store.originals(),beforeUpload:transfer=>store.rememberSyncAttempt(config,transfer),canUpload:()=>!legacyPrivateSync()&&!state.syncReview&&!privateSyncConflict&&!privateCopyOpen&&(!comparisonActive||!!progress)&&token===credential&&JSON.stringify(state.sync)===JSON.stringify(config)});
    if(token!==credential||JSON.stringify(state.sync)!==JSON.stringify(config))throw Error('Sync connection changed during transfer. Local edits retained; acknowledgement not applied.');
    if(result.remote)await receiveIncomingSync(captured.book,result,config,credential,!!progress);
    else if(result.confirmed||result.sha!==state.remoteSha||result.acknowledged?.length){
      await updateSyncMetadata({sha:result.sha,acknowledged:result.acknowledged,confirmed:result.confirmed,originals:result.originals});
    }
    progress?.('Recording confirmed GitHub revision...',1,2);
    privateSyncFailures=0;privateSyncRetryAt=0;
    if(error===privateSyncError)error='';
    privateSyncError=undefined;
    status=generation!==savedGeneration?'Unsaved changes - saving locally...':hasPendingContent(state)?'Saved locally — newer edits pending sync':'Synced with private repository';
    progress?.('Selected data synced with private GitHub.',2,2);
  } catch(e) {
    if(e instanceof IncomingSyncViewError){status='Incoming updates saved locally - editing and autosave paused';flash(e);return;}
    if(token!==credentialAtStart||JSON.stringify(state.sync)!==JSON.stringify(connection)){
      status='Sync connection changed — local copy retained';
      flash('The previous sync response was not applied to this connection. Local edits were retained. An upload already sent may still have reached GitHub.');return;
    }
    if(e instanceof GitHubAuthenticationError&&connection){
      try{await rejectPrivateCredential(connection,credentialAtStart);}
      catch(reason){status='Saved locally — sign in again; forgetting the rejected token failed';flash(reason);privateSyncError=error;return;}
      status='Saved locally — sign in to resume private sync';flash(e);privateSyncError=error;return;
    }
    if(e instanceof SyncPaused){status=generation!==savedGeneration?'NOT SAVED - download a backup':'Saved locally — sync paused';return;}
    if (e instanceof SyncConflict) {
      if(privateCopyOpen){status='Incoming conflict deferred while choosing a whole copy';return;}
      try{
        if(e.base&&connection){
          while(incomingSyncBlocked()&&!comparisonActive){
            if(privateCopyOpen){status='Incoming conflict deferred while choosing a whole copy';return;}
            status='Conflicting updates ready - finish the current edit to review';renderStatus();
            await new Promise(resolve=>setTimeout(resolve,200));
          }
          if(comparisonActive&&!progress||state.syncReview||token!==credentialAtStart||JSON.stringify(state.sync)!==JSON.stringify(connection))throw Error('Sync connection or review changed. Incoming conflict was not applied.');
          await flush();
          if(savedGeneration!==generation||pendingPhotoBlobs.size)throw Error('Local edits and photos must be saved before applying incoming conflict changes.');
          const current=clone(book),merged=e.draftLogRefusal?{local:current,remote:e.originalRemote,conflicts:[draftLogConflict],draftLogRefusal:e.draftLogRefusal,unchangedLocal:true}:await mergeForSync(e.base,current,e.originalRemote);
          e.local=merged.local;e.remote=merged.remote;e.conflicts=merged.conflicts;
          e.draftLogRefusal=combineDraftLogRefusals(e.draftLogRefusal,merged.draftLogRefusal);
          if(e.draftLogRefusal)e.message=draftLogRefusalMessage;
          if(!merged.unchangedLocal){
            await store.checkpoint('Local copy before automatic conflict merge',current,[],true);
            await receiveIncomingSync(current,{sha:e.sha,remote:merged.local,confirmed:e.confirmed?.confirmed??e.originalRemote,originals:e.originals,acknowledged:e.confirmed?.acknowledged},connection,credentialAtStart,!!progress);
          }else if(e.confirmed){
            await updateSyncMetadata({sha:e.sha,confirmed:e.confirmed.confirmed,acknowledged:e.confirmed.acknowledged,originals:e.originals});
          }
          if(!merged.conflicts.length&&!e.draftLogRefusal){status='Compatible incoming changes saved - sync pending';return;}
        }
        if(token!==credentialAtStart||JSON.stringify(state.sync)!==JSON.stringify(connection))throw Error('Sync connection changed. Incoming conflict was not applied.');
        privateSyncConflict=true;preservedSyncConflict=e;
        await updateSyncMetadata({paused:true,review:true,clearConflict:true,draftLogRefusal:e.draftLogRefusal});
        if(e.base)await updateSyncMetadata({sha:e.sha,confirmed:e.confirmed?.confirmed??e.originalRemote});
        if(e.originalRemote!==e.remote)await store.checkpoint('Original remote before automatic conflict merge',e.originalRemote,e.originals,true);
        await store.checkpoint('Remote conflict - not applied',e.remote,e.originals,true,connection?{config:connection,sha:e.sha,local:e.local,draftLogRefusal:e.draftLogRefusal}:undefined);
        await store.checkpoint('Local conflict - not uploaded',book);
      }catch(recoveryError){status=recoveryError instanceof IncomingSyncViewError?'Incoming updates saved locally - editing and autosave paused':'Sync conflict — recovery failed; saved locally';flash(recoveryError);return;}
      status = 'Sync conflict — saved locally';
    } else {
      privateSyncFailures=Math.min(privateSyncFailures+1,5);
      privateSyncRetryAt=Date.now()+Math.min(60000,5000*2**(privateSyncFailures-1));
      status = generation!==savedGeneration?'NOT SAVED - download a backup':state.sync?'Private sync interrupted — saved locally; connection retained, retry scheduled':'Recovery checkpoint failed - local save retained';
    }
    if(!comparisonActive||progress){flash(e);privateSyncError=error;}
  } finally { renderStatus(); }
  };
  privateSyncFlight=run();
  try{await privateSyncFlight;}finally{privateSyncFlight=undefined;schedulePrivateSync();}
}
function openConflict(conflict:SyncConflict):void {
  dialog('Sync conflict - choose deliberately',`<div class="menu"><button id="upload-local" ${state.sync&&token?'':'disabled'}>Upload local data to GitHub</button><button id="compare-conflict" class="primary">Compare versions or a backup</button></div><details class="file-imports"><summary>Choose a whole copy instead</summary><div class="menu"><button id="use-remote">Use remote version on this device</button><button id="keep-local">Keep local version and explicitly replace remote</button></div></details>`,d=>{
    d.querySelector<HTMLButtonElement>('#upload-local')!.onclick=()=>{d.close();openSnapshotUpload(()=>openConflict(conflict));};
    d.querySelector<HTMLButtonElement>('#compare-conflict')!.onclick=()=>openComparison(conflict);
    const useRemote=d.querySelector<HTMLButtonElement>('#use-remote')!,keepLocal=d.querySelector<HTMLButtonElement>('#keep-local')!;
    useRemote.textContent='Use latest GitHub copy';keepLocal.textContent='Replace GitHub with this copy';
    useRemote.onclick=()=>{d.close();void openWorkbookCopy('replace-local');};
    keepLocal.onclick=()=>{d.close();void openWorkbookCopy('replace-remote');};
  });
}
function openSnapshotUpload(back:()=>void):void{
  const d=dialog('Upload local data to GitHub',`<form id="snapshot-upload-form"><label>Device name<input id="snapshot-device" required maxlength="64" autocomplete="off" placeholder="For example, Phone or Desktop"></label><button class="primary" id="snapshot-upload">Upload local data to GitHub</button></form><p id="snapshot-upload-status" role="status"></p><p id="snapshot-upload-error" role="alert" hidden></p>`);
  const input=d.querySelector<HTMLInputElement>('#snapshot-device')!,button=d.querySelector<HTMLButtonElement>('#snapshot-upload')!,notice=d.querySelector<HTMLElement>('#snapshot-upload-status')!,failure=d.querySelector<HTMLElement>('#snapshot-upload-error')!;
  let uploading=false;
  const nameError=(cause:unknown)=>{if(!d.open||!d.isConnected)return;failure.hidden=false;failure.textContent=cause instanceof Error?cause.message:String(cause);flash(cause);};
  void bindBackupDeviceName(input,store,()=>{failure.hidden=true;},nameError,()=>d.open);
  d.querySelector<HTMLFormElement>('form')!.onsubmit=async e=>{
    e.preventDefault();if(uploading)return;
    if(!commitDraft())return;
    try{
      const device=comparisonDeviceName(input.value),captured=clone(book),config=state.sync?clone(state.sync):undefined,credential=token;
      uploading=true;button.disabled=true;input.disabled=true;failure.hidden=true;notice.textContent='Uploading a separate frozen copy of current memory; local saving is not required...';
      void store.rememberComparisonDeviceName(device).catch(nameError);
      const saved=await uploadComparisonSnapshot(config,credential,captured,device);
      notice.textContent=`Uploaded and verified ${snapshotDate(saved.time)} [${saved.device}]. The synced workbook and pending edits are unchanged. Choose this copy in Compare. Photo originals are not included.`;
      button.textContent='Upload another snapshot';
    }catch(error){failure.hidden=false;failure.textContent=error instanceof Error?error.message:String(error);notice.textContent='Upload not confirmed. Current memory is unchanged; this does not confirm local saving. Check uploaded copies before retrying.';flash(error);}
    finally{uploading=false;button.disabled=false;input.disabled=false;}
  };
  d.addEventListener('cancel',e=>{if(uploading)e.preventDefault();});
  d.querySelector<HTMLButtonElement>('.close')!.onclick=()=>{if(!uploading)d.close();};
  d.addEventListener('close',back,{once:true});
}
async function openSyncComparison():Promise<void>{
  if(comparisonActive)return;
  const config=state.sync;
  let conflict=preservedSyncConflict;
  try{
    if(!conflict&&state.syncReview&&config){
      const saved=await store.syncConflict(config);
      if(JSON.stringify(state.sync)!==JSON.stringify(config))throw Error('The sync destination changed. Open comparison again.');
      if(saved)conflict=new SyncConflict(saved.book,saved.sha,[],saved.local,undefined,saved.book,[],saved.draftLogRefusal);
    }
    if(conflict?.local){
      for(let attempt=0;attempt<5;attempt++){
        if(!commitDraft())return;
        await flush();const g=generation,current=clone(book);
        if(savedGeneration!==generation||pendingPhotoBlobs.size)throw Error('Save local edits and photos before opening the conflicting changes.');
        const draftLogRefusal=combineDraftLogRefusals(state.syncDraftLogRefusal,conflict.draftLogRefusal);
        if(draftLogRefusal){
          openComparison(new SyncConflict(conflict.remote,conflict.sha,conflict.originals,current,undefined,conflict.originalRemote,conflict.conflicts,draftLogRefusal));return;
        }
        const merged=await mergeForSync(conflict.local,current,conflict.remote);
        if(g!==generation||draft!==undefined)continue;
        conflict=new SyncConflict(merged.remote,conflict.sha,conflict.originals,current);
        openComparison(conflict);return;
      }
      throw Error('Finish the current edit before opening the conflicting changes. Your edits are retained.');
    }
    openComparison(conflict);
  }catch(error){flash(error);}
}
async function recheckPausedSync():Promise<void>{
  if(busy||comparisonActive||privateSyncFlight){flash('Close the comparison and wait for the current save or sync before rechecking.');return;}
  try{
    if(!commitDraft()||mealPanel?.commit()===false)return;
    const wasInert=root.inert;busy=true;root.inert=true;
    let preview:SyncRecheck;
    try{
      await saving;await navigationSaving;
      const g=generation,credential=token,config=JSON.stringify(state.sync);
      const canContinue=()=>generation===g&&draft===undefined&&token===credential&&JSON.stringify(state.sync)===config&&!comparisonActive;
      status='Rechecking paused sync - no upload or workbook replacement';renderStatus();
      const previousId=sessionStorage.getItem(`fnt-comparison:${book.id}`)??undefined;
      const current=await store.load();
      if(!current||current.version!==state.version)throw Error('Another tab changed the saved workbook. Recheck again.');
      preview=await prepareSyncRecheck(store,current,credential,previousId,canContinue,fetch,message=>{status=message;renderStatus();},{book:clone(book),photos:[...pendingPhotoBlobs.values()]});
      if(!canContinue())throw Error('The local workbook or connection changed. Recheck again; nothing was replaced.');
      status='Rechecking paused sync - preserving preview and previous review (no upload)';renderStatus();
      state=await store.stageSyncRecheck(preview);
      if(!canContinue())throw Error('The local workbook or connection changed. The previous review is preserved; recheck again.');
    }finally{root.inert=wasInert;busy=false;renderStatus();}
    status=preview.plan.draftLogRefusal?'Recheck blocked - current local and latest GitHub copies remain uncombined':preview.plan.conflicts.length?'Recheck ready - review only overlapping changes':'Recheck ready - compatible changes await confirmation';renderStatus();
    openComparison(new SyncConflict(preview.plan.remote,preview.plan.sha,preview.plan.originals,preview.plan.local,preview.plan.base,preview.plan.originalRemote,preview.plan.conflicts,preview.plan.draftLogRefusal),{reviewId:preview.reviewId,recheck:preview});
  }catch(error){status='Sync remains paused - recheck not applied';flash(error);renderStatus();}
}
async function openPreservedSyncReviews():Promise<void>{
  try{
    const entries=await store.syncRecheckHistory(book.id);
    dialog('Preserved paused reviews',`<div class="menu">${entries.map((entry,i)=>`<button data-preserved-review="${i}">${esc(new Date(entry.time).toLocaleString())}</button>`).join('')||'<p>No paused reviews have been rechecked yet.</p>'}</div>`,d=>{
      d.querySelectorAll<HTMLButtonElement>('[data-preserved-review]').forEach(button=>button.onclick=()=>{d.close();openComparison(undefined,{reviewId:entries[Number(button.dataset.preservedReview)].id,readOnly:true});});
    });
  }catch(error){flash(error);}
}
function openComparison(conflict?:SyncConflict,options?:{reviewId?:string;readOnly?:boolean;recheck?:SyncRecheck}):void{
  if(comparisonActive)return;
  if(busy){flash('Wait for the current save or sync to finish before comparing.');return;}
  if(!commitDraft())return;
  conflict??=preservedSyncConflict;
  let draftLogRefusal=combineDraftLogRefusals(state.syncDraftLogRefusal,conflict?.draftLogRefusal,options?.recheck?.plan.draftLogRefusal);
  const replacementSession=captureNutritionSession(),captured={...state,book:clone(book),pending:clone(state.pending)},capturedGeneration=generation;
  const reviewKey=`fnt-comparison:${book.id}`;
  let reviewId:string=uid(),reviewRevision=captured.book.revision;
  let reviewLocal:Workbook|undefined=captured.book;
  const sameLocalContent=(copy:Workbook)=>sameSharedWorkbook(copy,captured.book);
  try{reviewId=options?.reviewId||sessionStorage.getItem(reviewKey)||reviewId;if(!options?.readOnly)sessionStorage.setItem(reviewKey,reviewId);}catch(error){flash(`Could not remember the open comparison for refresh: ${String(error)}`);}
  let reviewWrites=Promise.resolve(),savedReview:import('./comparison-host').StoredComparisonReview|undefined,reviewClosed=false;
  let config=state.sync,credential=token;
  let applied=false,remoteHead=conflict&&config?{path:config.path,sha:conflict.sha}:undefined;
  const source=(copy:Workbook,kind:string,label:string,revision?:string):ComparisonSource=>({
    book:clone(copy),kind,label,revision,freshness:`Comparison copy captured: ${new Date().toLocaleString()}.`,
  });
  const local=source(options?.recheck?.plan.local??captured.book,'This device',options?.recheck?(draftLogRefusal?'Rechecked current local workbook (uncombined)':'Rechecked local choice with compatible changes'):'Current local workbook');
  const view=document.createElement('section');view.className='comparison-view';view.setAttribute('aria-label','Compare versions');
  const wasInert=root.inert;comparisonActive=true;root.inert=true;
  clearTimeout(privateSyncTimer);
  const pause=config&&!options?.readOnly?updateSyncMetadata({paused:true,review:true}):Promise.resolve();
  void pause.catch(error=>flash(error));
  document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(dialog=>dialog.close());
  document.body.classList.add('comparison-open');document.body.append(view);
  let files:ComparisonSnapshot[]=[];
  const commits=new Map<string,ComparisonCommit>();
  let dispose=()=>{};
  const host:ComparisonHost={
    featureSnapshots:true,
    local,
    remote:conflict?source(conflict.remote,'GitHub',options?.recheck&&draftLogRefusal?'Rechecked latest GitHub workbook (uncombined)':'Preserved sync-conflict copy',conflict.sha):undefined,
    applyBlocked:()=>draftLogRefusal||state.syncDraftLogRefusal?draftLogRefusalMessage:undefined,
    review:{
      load:async()=>{
        savedReview=await store.comparisonReview(reviewId);
        draftLogRefusal=combineDraftLogRefusals(draftLogRefusal,savedReview?.draftLogRefusal);
        if(savedReview){
          reviewRevision=savedReview.baseRevision;
          reviewLocal=[savedReview.left,savedReview.right].find(copy=>copy?.kind==='This device'&&copy.label==='Current local workbook')?.book;
          if(reviewLocal&&sameLocalContent(reviewLocal))reviewRevision=captured.book.revision;
          const target=savedReview.sync;
          if(target&&JSON.stringify(target.config)===JSON.stringify(config))remoteHead={path:target.path,sha:target.sha};
          if(draftLogRefusal||state.syncDraftLogRefusal){
            if(savedReview.left.label==='Rechecked local choice with compatible changes')savedReview.left={...savedReview.left,label:'Rechecked current local workbook (uncombined)'};
            if(savedReview.right?.label==='Rechecked GitHub choice with compatible changes')savedReview.right={...savedReview.right,label:'Rechecked latest GitHub workbook (uncombined)'};
          }
        }
        return savedReview;
      },
      save:review=>{
        if(options?.readOnly)return Promise.resolve();
        if(reviewClosed)return Promise.resolve();
        // Only the captured device source can rebase a saved review.
        if(review.left.book===local.book||review.right?.book===local.book){reviewRevision=captured.book.revision;reviewLocal=captured.book;}
        const target=config&&remoteHead?{config:clone(config),...remoteHead}:undefined;
        const snapshot={...review,baseRevision:reviewRevision,sync:target,...(draftLogRefusal?{draftLogRefusal}:{})};
        const write=reviewWrites.then(async()=>{
          const sources=!savedReview||savedReview.baseRevision!==snapshot.baseRevision||savedReview.left.book!==snapshot.left.book||savedReview.right?.book!==snapshot.right?.book||JSON.stringify(savedReview.sync)!==JSON.stringify(target);
          await store.saveComparisonReview(reviewId,snapshot,sources);savedReview=snapshot;
        });
        reviewWrites=write.catch(error=>flash(`Comparison review could not be saved: ${String(error)}`));
        return write;
      },
    },
    connection:{connected:()=>!!config&&!!credential,connect:()=>new Promise<boolean>(resolve=>openSync({readOnly:true,complete:connected=>{
      const changed=JSON.stringify(config)!==JSON.stringify(state.sync)||credential!==token;
      if(changed){privateSyncConflict=false;preservedSyncConflict=undefined;}
      if(connected||changed){config=state.sync;credential=token;files=[];commits.clear();remoteHead=undefined;}
      if(!connected){resolve(false);return;}
      void updateSyncMetadata({paused:true,review:true}).then(()=>resolve(true),error=>{flash(error);resolve(false);});
    }}))},
    readRemote:async()=>{
      await pause;
      const destination=config;if(!destination||!credential)throw Error('Connect Private GitHub sync to read the latest saved copy.');
      const received=await syncGitHub({...captured,sync:destination},credential,fetch,[],{readOnly:true});
      if(!received.remote)throw Error('The saved GitHub workbook was not returned. Neither copy was changed.');
      remoteHead={path:received.readPath??destination.path,sha:received.sha};
      const loaded=source(received.remote,'GitHub',received.readPath??destination.path,received.sha);
      if(received.readPath&&received.readPath!==destination.path)loaded.freshness+=` Saved sync destination remains ${destination.path}. Reconnect in Recovery to update it; this comparison did not change the connection.`;
      return loaded;
    },
    uploads:{
      list:async workbook=>{files=await listComparisonSnapshots(config,credential,workbook);return files;},
      read:async entry=>{
        const listed=files.find(file=>file.path===entry.path&&file.sha===entry.sha);
        if(!listed)throw Error('This uploaded copy is not in the current snapshot list. Refresh the list first.');
        return source(await readComparisonSnapshot(config,credential,listed),`${listed.device} upload`,snapshotDate(listed.time),listed.sha);
      },
      delete:async entry=>{
        const listed=files.find(file=>file.path===entry.path&&file.sha===entry.sha);
        if(!listed)throw Error('Refresh uploads before deleting this copy.');
        await deleteComparisonSnapshot(config,credential,listed);files=files.filter(file=>file.path!==listed.path);
      },
    },
    commits:{
      list:async page=>{
        const result=await listComparisonCommits(config,credential,page);for(const commit of result.commits)commits.set(commit.sha,commit);
        return result;
      },
      read:async entry=>{
        const listed=commits.get(entry.sha);if(!listed)throw Error('This commit is not in the current history list. Open Commits first.');
        const selected=await readComparisonCommit(config,credential,listed),loaded=source(selected.book,'GitHub commit',`${selected.path} · ${listed.sha.slice(0,8)}`,listed.sha);
        loaded.freshness=`Committed: ${new Date(listed.time).toLocaleString(undefined,{timeZoneName:'short'})}.`;return loaded;
      },
    },
    syncDestination:()=>config&&credential&&remoteHead?`${config.owner}/${config.repo} · ${remoteHead.path}${remoteHead.path!==config.path?' (also updates your saved sync path)':''}`:undefined,
    apply:options?.readOnly?undefined:async request=>{
      await pause;await privateSyncFlight;
      if(applied||busy)throw Error('This comparison has already been applied or another operation is running.');
      if(options?.recheck&&(token!==credential||JSON.stringify(state.sync)!==JSON.stringify(options.recheck.config)))throw Error('The sync connection changed after recheck. Nothing was replaced; recheck again.');
      if(capturedGeneration!==generation||!syncEqual(book,captured.book))throw Error('The local workbook changed after comparison opened. Close and compare again; your newer edits were not replaced.');
      if(reviewRevision!==captured.book.revision||reviewLocal&&!sameLocalContent(reviewLocal))throw Error('The local workbook changed since this comparison was saved. Your choices were retained. Use the computer icon to compare the current local copy, or close and compare again before applying.');
      const refusal=combineDraftLogRefusals(draftLogRefusal,savedReview?.draftLogRefusal,state.syncDraftLogRefusal);
      await store.assertComparisonAdmission(state.version,refusal);
      request.progress?.('Checking selected changes and formula dependencies...',0,6);
      const selected=await mergeComparison(request.left,request.right,request.choices,{semantics:request.semantics,draftLogRefusal:refusal,compatibleRecheck:options?.recheck&&!options.recheck.plan.conflicts.length?options.recheck.plan.local:undefined});
      const {book:prepared}=await runSyncCodec({kind:'nutrition',before:captured.book,after:selected},{snapshots:true}) as {book:Workbook;changed:boolean};
      const merged=withDevicePreferences(prepared,captured.book);
      if(request.sync&&(!config||!credential||!remoteHead))throw Error('Read the current GitHub copy before applying and syncing.');
      busy=true;status='Validating selection and saving recovery copies...';renderStatus();
      clearTimeout(compactionTimer);compactionTimer=undefined;
      let saved=false;
      try{
        request.progress?.('Checking saved local and GitHub revisions...',1,6);
        await saving;await navigationSaving;
        if(capturedGeneration!==generation)throw Error('The local workbook changed during comparison. Compare again.');
        const current=await store.load();
        if(!current||current.version!==state.version)throw Error('Another tab changed this workbook. Close and compare again; nothing was replaced.');
        const target=request.sync?{config:{...config!,path:remoteHead!.path},sha:remoteHead!.sha}:undefined;
        if(target){
          const latest=await syncGitHub({...current,sync:target.config},credential,fetch,[],{readOnly:true});
          if(latest.sha!==target.sha)throw Error('GitHub changed after comparison opened. Read the latest copy and compare again; neither workbook was replaced.');
        }
        status='Saving complete pre-apply backup...';renderStatus();
        request.progress?.(status,2,6);
        const recoveryArchive=await store.backupBlob({...state,book:clone(book)},merged,false,[...pendingPhotoBlobs.values()],true);
        status='Saving both comparison sources...';renderStatus();
        request.progress?.(status,3,6);
        await store.checkpoint('Comparison left source - before apply',request.left,[],true);
        await store.checkpoint('Comparison right source - before apply',request.right,[],true);
        merged.revision=Math.max(book.revision,merged.revision)+1;
        const inverse:History=merged.id===book.id?structuralUndo(book,merged):{book:clone(book)},history=appendCommittedUndoHistory(clone(currentUndoHistory()),inverse);
        if(capturedGeneration!==generation||!syncEqual(book,captured.book))throw Error('The local workbook changed while recovery was being saved. Nothing was replaced.');
        status='Saving selected workbook and undo history...';renderStatus();
        request.progress?.(status,4,6);
        await replaceNutritionWorkbook(replacementSession,()=>store.save(merged,state.version,'Apply comparison selections',true,undefined,{recoveryArchive,recoveryBook:clone(book),undoHistory:history,comparisonSync:target,pauseSync:!request.sync,comparisonApply:true,photos:[...pendingPhotoBlobs.values()]}),async()=>{
          saved=true;applied=true;
          compactionWrites=0;fullSaveRequired=false;scopedChanges.length=0;
          pendingPhotoBlobs.clear();navigationError=undefined;
          privateSyncConflict=false;preservedSyncConflict=undefined;adoptSavedWorkbook(undefined,history);
          if(target&&rememberPrivateSync)await store.rememberSyncToken(target.config,credential);
          error='';status='Selected data saved locally; both sources and the previous workbook are in Recovery.'+(request.sync?'':' Automatic sync paused until Save or reconnect.');
          channel?.postMessage({version:state.version});render();
        },{allowUnsaved:true});
      }catch(error){
        if(saved){status='Selection saved locally; a follow-up step failed. Inspect Recovery before retrying.';flash(error);if(incomingPublicationFailed)throw error;}
        else{status='Comparison not applied - original workbook retained';throw error;}
      }finally{busy=incomingPublicationFailed;renderStatus();}
      if(request.sync&&saved){request.progress?.('Syncing confirmed selection with GitHub...',5,6);await manualSave(false,(message)=>request.progress?.(message,5,6));}
      request.progress?.('Selected workbook saved.',6,6);
    },
    close:()=>{
      reviewClosed=true;
      if(!options?.readOnly&&(applied||!config)){
        try{sessionStorage.removeItem(reviewKey);}catch(error){flash(`Could not clear the open-comparison preference: ${String(error)}`);}
        void reviewWrites.then(()=>store.clearComparisonReview(reviewId)).catch(error=>flash(`Could not clear the saved comparison review: ${String(error)}`));
      }
      dispose();view.remove();root.inert=wasInert||incomingPublicationFailed;comparisonActive=false;document.body.classList.remove('comparison-open');
      root.querySelector<HTMLButtonElement>('[data-action="file"]')?.focus();
      if(!applied&&!incomingPublicationFailed)schedulePrivateSync();
    },
  };
  if(options?.recheck&&!options.recheck.plan.conflicts.length&&!draftLogRefusal){
    const preview=options.recheck;
    const surface=dialog('Compatible sync merge ready',`<p data-recheck-progress role="status"></p><div class="button-row"><button type="button" class="primary" data-confirm-recheck>Confirm merged workbook and sync</button><button type="button" data-cancel-recheck>Not now</button></div>`,d=>{
      const confirm=d.querySelector<HTMLButtonElement>('[data-confirm-recheck]')!,cancel=d.querySelector<HTMLButtonElement>('[data-cancel-recheck]')!,message=d.querySelector<HTMLElement>('[data-recheck-progress]')!;
      confirm.onclick=async()=>{
        confirm.disabled=true;cancel.disabled=true;d.querySelector<HTMLButtonElement>('.close')!.disabled=true;
        try{
          await host.apply!({left:preview.plan.local,right:preview.plan.remote,choices:[],sync:true,progress:text=>{message.textContent=text;}});
          d.close();
        }catch(error){message.textContent=String(error);confirm.disabled=false;cancel.disabled=false;d.querySelector<HTMLButtonElement>('.close')!.disabled=false;}
      };
      cancel.onclick=()=>d.close();
      d.addEventListener('cancel',event=>{if(confirm.disabled)event.preventDefault();});
      d.addEventListener('close',()=>host.close(),{once:true});
    });
    dispose=()=>surface.remove();
  }else dispose=mountWorkbookComparison(view,host);
}
function renderSaveStatus():void{
  refreshSyncPhotoWarning();
  for(const [action,entries]of [['undo',undo],['redo',redo]] as const){
    const button=root.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);if(!button)continue;
    const local=activeCellTextEdit(),partial=undo.at(-1)?.textHistory;
    const count=local?(action==='undo'?local.groups.undoCount:local.groups.redoCount):entries.reduce((count,entry)=>count+(entry.textHistory?(action==='undo'?entry.textHistory.cursor:entry.textHistory.points.length-1):1),0)+(action==='redo'&&partial?partial.points.length-1-partial.cursor:0);
    const available=historyAvailable(action);
    button.dataset.historyCount=String(count);
    button.disabled=busy||!available;
    button.dataset.shortcutLabel=`${action==='undo'?'Undo':'Redo'} (${!count&&available?'earlier history available':`${count} available`})`;
  }
  const paint=(container:HTMLElement,parts:(string|HTMLAnchorElement)[])=>{
    const nodes:Node[]=parts.filter(part=>typeof part!=='string'||part.length>0).map(part=>typeof part==='string'?document.createTextNode(part):part);
    const current=container.firstChild,desired=nodes[0];
    if(container.childNodes.length===1&&nodes.length===1&&current instanceof Text&&desired instanceof Text&&current.data.length>0&&desired.data.length>0){
      if(current.data!==desired.data)current.data=desired.data;
      return;
    }
    if(container.childNodes.length!==nodes.length||nodes.some((node,index)=>!container.childNodes[index].isEqualNode(node)))container.replaceChildren(...nodes);
    else nodes.forEach((node,index)=>{
      const current=container.childNodes[index];
      if(current instanceof HTMLAnchorElement&&node instanceof HTMLAnchorElement)current.onclick=node.onclick;
    });
  };
  const conflictLink=(text:string)=>{
    const link=document.createElement('a');link.href='#compare-versions';link.textContent=text;
    link.onclick=event=>{event.preventDefault();void openSyncComparison();};return link;
  };
  const el = document.querySelector<HTMLElement>('#save-state');
  if(el){
    let text=draft!==undefined?'Editing cell - not saved yet':appendDraft?'Editing new option - not saved yet':colorPicker?.pending?'Previewing color - release to apply':busy&&status.startsWith('Saved')?'Finishing complete save...':status;
    if((draft!==undefined||appendDraft)&&(status.startsWith('Remote updates ready')||status.startsWith('Conflicting updates ready')))text+=' — '+status;
    if(state?.syncReview&&!busy&&draft===undefined&&status.startsWith('Saved'))text='Saved locally — sync paused';
    else if(state?.syncPaused&&!state.syncReview&&!busy&&draft===undefined&&!text.includes('sync paused'))text+=' — sync paused';
    if(token&&!rememberPrivateSync&&status==='Synced with private repository')text+=' — sign-in is temporary; reconnect after reloading';
    if(store?.connectionError)text='Local storage unavailable - current memory retained; download an independent backup'+(status.startsWith('GitHub replaced and read-back verified')?' — '+status:'');
    const parts:(string|HTMLAnchorElement)[]=[];
    if((privateSyncConflict||state?.syncReview)&&!busy&&draft===undefined)parts.push(conflictLink(text));
    else{
      if(state?.sync&&!token&&status.startsWith('Saved')&&!busy&&draft===undefined)text+=' — sign in to resume private sync';
      if(store?.connectionError){
        const recovery=document.createElement('a');recovery.href='#local-storage-error';recovery.textContent=text;
        recovery.onclick=event=>{event.preventDefault();reportLocalStorageFailure(store.connectionError??localStorageFailure,true);void recheckLocalStorage();};
        parts.push(recovery);
      }else parts.push(text);
    }
    if(store?.recoveryError||memoryRecoveryFailure){
      const recovery=document.createElement('a');recovery.href='#independent-recovery';recovery.textContent='Independent recovery unavailable — review copies or retry';
      recovery.onclick=event=>{event.preventDefault();void openIndependentRecovery(false);};
      parts.push(' — ',recovery);
    }else if(store?.recoveryPending){
      parts.push(' — Independent recovery updating — keep this page open');
    }
    if(legacyPrivateSync()&&!busy&&draft===undefined){
      const migration=document.createElement('a');migration.href='#canonical-workbook';migration.textContent='Move sync to fnt-data.json (legacy automatic sync stopped)';
      migration.onclick=event=>{event.preventDefault();void openWorkbookCopy('migrate-canonical');};parts.push(' — ',migration);
    }
    if(state?.sync&&(syncMissingPhotos.length||syncPhotoCheckError)){
      const warning=document.createElement('a');warning.href='#missing-sync-photos';
      warning.textContent=syncPhotoCheckError?'Photo availability warning':`${syncMissingPhotos.length} missing photo${syncMissingPhotos.length===1?'':'s'} — review sync warning`;
      warning.onclick=event=>{event.preventDefault();void openSyncPhotoWarning();};parts.push(' — ',warning);
    }
    if(localStorageRecoveryWarning)parts.push(' — ',localStorageRecoveryWarning);
    paint(el,parts);
    const className=`save-state ${error||store?.connectionError||store?.recoveryError||memoryRecoveryFailure ? 'bad' : ''}`;if(el.className!==className)el.className=className;
  }
  const alert = document.querySelector<HTMLElement>('#error');
  if (alert) {
    const message=alert.querySelector<HTMLElement>('.error-message')!;
    paint(message,error&&(privateSyncConflict||state?.syncReview)?[conflictLink(error)]:[error]);alert.hidden=!error;
    const dismiss=alert.querySelector<HTMLButtonElement>('.error-dismiss')!;
    dismiss.onpointerdown=event=>{
      const active=document.activeElement;
      const textControl=active instanceof HTMLTextAreaElement||
        active instanceof HTMLInputElement&&['text','search','url','tel','email','password','number'].includes(active.type);
      if(textControl&&!active.readOnly&&!active.disabled||active instanceof HTMLElement&&active.isContentEditable)event.preventDefault();
    };
    dismiss.onclick=()=>{error='';renderStatus();};
    positionTouchEditor();
  }
  const review=root.querySelector<HTMLButtonElement>('#sync-review');
  if(review){review.hidden=!state?.syncReview&&!privateSyncConflict;review.onclick=()=>void openSyncComparison();}
}
function renderStatus(refreshMeal=true): void {
  renderSaveStatus();
  updateCalculationState();
  const disableEditor=(input:HTMLInputElement|HTMLTextAreaElement)=>{input.disabled=busy||!editableReference()||!!gridReference()?.error;};
  const formula=root.querySelector<HTMLTextAreaElement>('#formula');if(formula)disableEditor(formula);
  root.querySelector('#grid-scroll')?.querySelectorAll<HTMLTextAreaElement>('.cell-inline-editor').forEach(disableEditor);
  if(expandedEditor)disableEditor(expandedEditor.input);
  if(root.querySelector('[data-action="bold"]')){
    const format=inGrid(selected.r,selected.c)?current().format:undefined;
    for(const flag of ['bold','italic','underline','strikethrough','wrap'] as const)root.querySelector(`[data-action="${flag}"]`)?.setAttribute('aria-pressed',String(flag==='wrap'&&inGrid(selected.r,selected.c)?cellWrapReader(sheet().rows[selected.r].id,sheet().columns[selected.c].id):!!format?.[flag]));
  }
  const groupAxis=selectionMode()==='rows'?'row':selectionMode()==='columns'?'column':undefined;
  const groupAxes:('row'|'column')[]=groupAxis?[groupAxis]:['row','column'];
  for(const [action,kind,label]of [['summary-group','summary','summary'],['plain-group','range','plain']] as const){
    const button=root.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);if(!button)continue;
    const grouped=kind==='summary'
      ?groupAxes.some(axis=>groupingSelection(kind,axis).targets.length>0)
      :!!groupAxis&&groupingSelection(kind,groupAxis).targets.length>0;
    button.setAttribute('aria-pressed',String(grouped));button.title=`${grouped?'Remove':'Create'} ${label} group`;
    if(kind==='summary'){button.setAttribute('aria-label',button.title);button.parentElement?.setAttribute('data-active',String(grouped));}
    button.disabled=!arrangingToolbar&&(busy||!editableReference()||!!gridReference()?.error);
  }
  const addSummary=root.querySelector<HTMLButtonElement>('[data-action="add-summary-group"]');
  const joinGroup=root.querySelector<HTMLButtonElement>('[data-action="add-to-group"]');
  if(joinGroup){
    const items=groupAxis==='row'?sheet().rows:sheet().columns;
    const detach=!!groupAxis&&canDetachFromGroup(sheet(),groupAxis,selectedAxisIndices(groupAxis).map(i=>items[i].id),selectionScope);
    joinGroup.setAttribute('aria-pressed',String(detach));
    joinGroup.setAttribute('aria-label',detach?'Detach from group':'Join group');
    joinGroup.title=detach?'Detach selected rows, columns or summary groups, keeping their nested groups':'Join selected rows or columns to the plain and summary groups immediately above or left';
    joinGroup.disabled=!arrangingToolbar&&(busy||!editableReference()||!!gridReference()?.error);
  }
  if(addSummary)addSummary.disabled=!arrangingToolbar&&(root.querySelector('[data-action="summary-group"]')?.getAttribute('aria-pressed')!=='true'||busy||!editableReference()||!!gridReference()?.error);
  const moveDisabled=!arrangingToolbar&&(busy||!moveToEdgeTarget());
  for(const button of root.querySelectorAll<HTMLButtonElement>('[data-action="move-to-top"],[data-action="move-to-bottom"]'))button.disabled=moveDisabled;
  const assignment=root.querySelector<HTMLButtonElement>('[data-action="dropdown-source"]');
  if(assignment){
    const s=sheet(),row=s.rows[selected.r].id,column=s.columns[selected.c].id;
    const assigned=inGrid(selected.r,selected.c)&&s.validations.some(rule=>rule.rows.includes(row)&&rule.columns.includes(column));
    assignment.setAttribute('aria-pressed',String(assigned));
  }
  const tag=root.querySelector<HTMLButtonElement>('[data-action="hypothetical"]');
  if(tag){
    const selection=hypotheticalSelection(),all=!!selection?.ids.length&&selection.tagged===selection.ids.length,mixed=!!selection?.tagged&&!all;
    const label=getHypotheticalStyle(book).label;
    tag.setAttribute('aria-pressed',mixed?'mixed':String(all));
    tag.dataset.shortcutLabel=`${all?'Remove':'Add'} ${label} tag`;
    tag.title=mixed?`Add ${label} to the selection (mixed tags)`:`${all?'Remove':'Add'} ${label} tag`;
  }
  if(refreshMeal&&mealPanel&&!referenceId&&sheetId===mealSheet)mealPanel.refresh();
  if(refreshMeal&&cookingPanel&&!referenceId&&sheetId===cookingSheet&&book.id===cookingBook)cookingPanel.refresh();
}
function categoryTabHtml(kind:'sheet'|'reference',group:string,label:string,expanded:boolean,source?:ReferenceSource):string{
  return`<button type="button" class="sheet-tab tab-category${source?.archived?' archived':''}" data-${kind}-group="${esc(group)}"${source?` data-reference="${source.id}"`:''} aria-expanded="${expanded}">${esc(label)}<span class="category-chevron">${dropdownArrowHtml}</span></button>`;
}
function addTabHtml(reference:boolean):string{
  const label=reference?'Add dropdown source':'Add sheet';
  return`<button type="button" class="tab-add-action" data-action="${reference?'new-reference':'new-sheet'}" title="${label}" aria-label="${label}">${toolbarIcon('add')}</button>`;
}
function referenceTabsHtml():string{
  const button=(source:ReferenceSource,label=referenceLabel(source),category?:string)=>category?categoryTabHtml('reference',category,label,book.pickerSources[`dd-group-collapsed:${category.toLowerCase()}`]!=='true',source):`<button class="sheet-tab ${source.id===referenceId?'current ':''}${source.archived?'archived':''}" data-reference="${source.id}">${esc(label)}</button>`;
  const node=(g:ReferenceNavigation,depth=1):string=>g.group?`<span class="reference-tab-group reference-group-depth-${depth}" role="group" aria-label="${esc(g.group)}">${button(g.members.find(s=>s.id===referenceId)??g.members[0],g.label,g.group)}<span class="reference-group-members" ${book.pickerSources[`dd-group-collapsed:${g.group.toLowerCase()}`]==='true'?'hidden':''}>${g.children.map(child=>node(child,depth+1)).join('')}</span></span>`:button(g.members[0]);
  return`<div class="tabs">${referenceNavigation(book).map(g=>node(g)).join('')}${addTabHtml(true)}<span class="tab-drop-marker" hidden></span></div>`;
}
function workbookTabsHtml():string{
  const button=(tab:Sheet)=>`<button class="sheet-tab ${tab.id===sheetId?'current':''}" data-sheet="${tab.id}" style="--tab-color:${esc(tab.color)}">${esc(tab.name)}</button>`,seen=new Set<string>();
  const tabs=book.sheets.map(tab=>{
    const group=book.sheetTabGroups?.[tab.id];if(!group)return button(tab);
    if(seen.has(group))return'';seen.add(group);
    const collapsed=book.sheetTabCollapsed?.includes(group);
    return`<span class="reference-tab-group reference-group-depth-1 sheet-tab-group" role="group" aria-label="${esc(group)}">${categoryTabHtml('sheet',group,group,!collapsed)}<span class="reference-group-members"${collapsed?' hidden':''}>${book.sheets.filter(sheet=>book.sheetTabGroups?.[sheet.id]===group).map(button).join('')}</span></span>`;
  }).join('');
  return`<div class="tabs">${tabs}${addTabHtml(false)}<span class="tab-drop-marker" hidden></span></div>`;
}
let captureViewport:(()=>{row:string;index:number;offset:number}|undefined)|undefined;
function render(options?:{preserveViewport:boolean;preserveWorkbook?:boolean}): void {
  const activeInput=document.activeElement;
  const mealInput=mealPanel&&(activeInput instanceof HTMLInputElement||activeInput instanceof HTMLTextAreaElement)&&mealPanel.element.contains(activeInput)?activeInput:undefined;
  const mealFocus=!!mealInput;
  const mealSelection=mealInput&&mealInput.selectionStart!==null?{start:mealInput.selectionStart,end:mealInput.selectionEnd,direction:mealInput.selectionDirection}:undefined;
  mealPanel?.rememberScroll();
  const retainedPanelScroll=restoreSheetPanel();
  const restoreTouchFocus=!!touchCell&&document.activeElement?.id==='formula';
  hideTouchEditor();
  selectionHandles?.close();selectionHandles=undefined;closeSelectionMenu?.();
  closeMoveAutoScroll?.();closeMoveAutoScroll=undefined;
  groupEdgeTargets=undefined;edgeMoveGroups=undefined;
  cancelAnimationFrame(selectionPaintFrame);selectionPaintFrame=0;
  const toolbarScroll=root.querySelector<HTMLElement>('.toolbar')?.scrollLeft??0;
  closeToolbar?.();closeToolbar=undefined;
  tableSelectionControl?.close();tableSelectionControl=undefined;
  stickyTableHeaders?.close();stickyTableHeaders=undefined;
  paintGridColumnResize=undefined;validateGridColumnLayout=undefined;
  hideShortcutHint();
  groupControls?.close();groupControls=undefined;
  closeCellDropdown?.();
  if(draft===undefined)closeExpandedEditor();
  if(!openingExistingData&&!options?.preserveWorkbook&&ensureTableSheetSpace(book)){const warning=error;changed('Add blank sheet space');error=warning;}
  engine.beginPass();
  if(referenceId&&!activeReference())referenceId=book.references?.find(source=>!source.workbookOnly)?.id;
  if(activeReference()?.workbookOnly){
    const table=book.tables.find(table=>table.id===activeReference()!.table);
    referenceId=undefined;workbookView=undefined;
    if(table)sheetId=table.sheet;else flash(Error('The workbook-only dropdown backing table is missing.'));
  }
  document.body.classList.toggle('dd-mode',!!referenceId);
  const view=gridReference();
  if(view?.sheet)sheetId=view.sheet.id;
  const s = sheet();
  exerciseCellReader=()=>false;
  cellWrapReader=(row,column)=>!!getCell(s,row,column).format?.wrap;
  if(!referenceId&&isMasterSheet(book,s)){
    try{
      exerciseCellReader=createMealExerciseCellReader(book,s);
      const logging=masterLogging(book,s);
      cellWrapReader=createMealExerciseWrapReader(s,mealLogConfig(book,s).table,exerciseCellReader,row=>isMasterDayMarker(scalar(engine.cell(s.id,row,logging.marker.column))));
    }catch(error){flash(error);}
  }
  measureEditedRow=undefined;
  pendingExerciseEditors.clear();cancelAnimationFrame(exerciseEditorFrame);exerciseEditorFrame=0;
  const mealVisible=!!mealPanel&&!referenceId&&s.id===mealSheet&&(mealPanel.tableMode?isIngredientsSheet(s):isMasterSheet(book,s)||mealPanel.tab==='nutrition'&&isMealsSheet(s));
  const cookingVisible=!!cookingPanel&&!referenceId&&s.id===cookingSheet&&book.id===cookingBook;
  const visiblePanel=mealVisible?mealPanel:cookingVisible?cookingPanel:undefined;
  document.body.classList.toggle('meal-log-open',!!visiblePanel);
  if(!visiblePanel)document.body.classList.remove('meal-log-keyboard');
  if (!s.rows.length || !s.columns.length) return;
  const pageConfig=pagination();calendarPlan=undefined;calendarRows=undefined;calendarTail=[];masterLandingScroll=undefined;
  if(pageConfig?.mode==='calendar'){
    try{
      calendarPlan=getDatePlan(s,pageConfig);
      if(calendarContext!==s.id){datePage=0;calendarContext=s.id;}
      calendarTail=sheetTableTail(book,s,20);
      if(scrollTarget!==undefined){const target=typeof scrollTarget==='object'?scrollTarget.row:scrollTarget;if(!calendarTail.includes(target))datePage=calendarPlan.rowPage.get(target)??datePage;}
      datePage=Math.min(datePage,Math.max(0,calendarPlan.pages.length-(calendarPlan.unassigned.length?0:1)));
      const tail=new Set(calendarTail);
      calendarRows=[calendarPlan.header,...(datePage===calendarPlan.pages.length?calendarPlan.unassigned:calendarPlan.pages[datePage]??[]).filter(row=>!tail.has(row)),...calendarTail];
      if(!calendarRows.includes(selected.r)){selected.r=calendarRows[1]??calendarRows[0];anchor={...selected};selectionKind='cells';extraSelections=[];}
    }catch(e){flash(e);}
  }else calendarContext='';
  try{sessionStorage.setItem('fnt-current-sheet',s.id);}catch(e){error=`Could not remember the selected tab: ${String(e)}`;}
  const gridExtent=s.gridSpace&&!view?sheetGridExtent(book,s):{rows:s.rows.length,columns:s.columns.length};
  selected.r=Math.min(selected.r,gridExtent.rows-1); selected.c=Math.min(selected.c,gridExtent.columns-1);
  anchor.r=Math.min(anchor.r,gridExtent.rows-1); anchor.c=Math.min(anchor.c,gridExtent.columns-1);
  if(view?.rows.length&&view.columns.length&&selectionKind==='cells'&&!inGrid(selected.r,selected.c)){selected={r:s.rows.findIndex(r=>r.id===(view.rows[1]??view.rows[0])),c:s.columns.findIndex(c=>c.id===view.columns[0])};anchor={...selected};selectionKind='cells';}
  const previousGrid=root.querySelector<HTMLElement>('#grid-scroll'),viewKey=s.id+(referenceId??'')+(calendarPlan?':date:'+datePage:''),sameSheet=renderedSheet===viewKey;
  const previousViewport=sameSheet&&options?.preserveViewport?captureViewport?.():undefined;
  if(!sameSheet)extraSelections=[];
  if(tableSelectionTarget&&!(view?.table?[view.table]:allTables(book)).some(t=>t.id===tableSelectionTarget&&t.sheet===s.id))tableSelectionTarget=undefined;
  if(selectionKind==='cells')selectionScope=tableSelectionMode?tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id)?.id:undefined;
  if(selectionScope&&!scopedSelectionTable()){selectionScope=undefined;selectionKind='cells';anchor={...selected};}
  const selectedRanges=currentSelections();
  const tabScroll=root.querySelector<HTMLElement>('.tabs')?.scrollLeft??0;
  const collapsedRows=new Set(s.groups.filter(g=>!g.table&&g.axis==='row'&&g.collapsed).flatMap(g=>outlineMembers(g,s.groups)));
  const collapsedColumns=new Set(s.groups.filter(g=>!g.table&&g.axis==='column'&&g.collapsed).flatMap(g=>outlineMembers(g,s.groups)));
  const pins=s.columns.filter(column=>column.pinned).map(column=>column.id);
  const memberships=tableGroupMembership(book,s);
  const hypotheticalRows=hypotheticalMembers(s,'row'),hypotheticalColumns=hypotheticalMembers(s,'column');
  const rowHypo=hypotheticalProjection(book,s,'row'),columnHypo=hypotheticalProjection(book,s,'column');
  hypotheticalView={generation,sheet:s,row:{members:hypotheticalRows,projection:rowHypo},column:{members:hypotheticalColumns,projection:columnHypo}};
  const hiddenTables=showHypothetical?undefined:new Map(memberships.map(({owner,rows,columns})=>[owner.id,{
    rows:new Set([...rows].filter(row=>owner.columns[0]&&rowHypo(row,owner.columns[0].column))),
    columns:new Set([...columns].filter(column=>columnHypo(owner.header,column)))
  }]));
  const sheetTables=memberships.map(table=>{
    const hidden=hiddenTables?.get(table.owner.id);
    return hidden?{...table,hiddenRows:new Set([...table.hiddenRows,...hidden.rows]),hiddenColumns:new Set([...table.hiddenColumns,...hidden.columns])}:table;
  });
  const cellTable=(row:string,column:string)=>sheetTables.find(table=>table.rows.has(row)&&table.columns.has(column))?.owner;
  maskedCell=(row,column)=>sheetTables.some(table=>table.rows.has(row)&&table.columns.has(column)&&(table.hiddenRows.has(row)||table.hiddenColumns.has(column)))||!showHypothetical&&(rowHypo(row,column)||columnHypo(row,column));
  const columns = s.columns.map((c,i) => ({...c,i})).filter(c => c.i<gridExtent.columns&&!c.hidden && !collapsedColumns.has(c.id)&&(showHypothetical||!hypotheticalColumns.has(c.id)||s.rows.some(row=>!columnHypo(row.id,c.id)))&&(!view||view.columns.includes(c.id)));
  const pagePositions=calendarRows?new Map(calendarRows.map((r,i)=>[r,i])):undefined;
  const rows = s.rows.map((r,i) => ({...r,i})).filter(r => r.i<gridExtent.rows&&(!pagePositions||pagePositions.has(r.i))&&!r.hidden && !collapsedRows.has(r.id)&&(showHypothetical||!hypotheticalRows.has(r.id)||columns.some(column=>!rowHypo(r.id,column.id)))&&(!view||view.rows.includes(r.id)));
  if(pagePositions)rows.sort((a,b)=>pagePositions.get(a.i)!-pagePositions.get(b.i)!);
  if(calendarRows)calendarRows=rows.map(r=>r.i);
  const firstOwned=new Map(sheetTables.map(({owner,rows:ownedRows,columns:ownedColumns})=>[owner.id,{
    row:rows.find(row=>ownedRows.has(row.id))?.id,column:columns.find(column=>ownedColumns.has(column.id))?.id
  }]));
  groupProjection=tableGroupProjection(book,s,rows.map(row=>row.id),columns.map(column=>column.id),hiddenTables);
  if(maskedCell(s.rows[selected.r].id,s.columns[selected.c].id)){
    const owner=tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id);
    const availableRows=options?.preserveViewport?[...rows].sort((a,b)=>Math.abs(a.i-selected.r)-Math.abs(b.i-selected.r)):rows;
    const availableColumns=options?.preserveViewport?[...columns].sort((a,b)=>Math.abs(a.i-selected.c)-Math.abs(b.i-selected.c)):columns;
    const available=(owned:boolean)=>{
      for(const row of availableRows)for(const column of availableColumns)if((!owned||!owner||(row.id===owner.header||owner.rows.includes(row.id))&&owner.columns.some(field=>field.column===column.id))&&!maskedCell(row.id,column.id))return{r:row.i,c:column.i};
    };
    const replacement=available(true)??available(false);
    if(replacement){selected=replacement;anchor={...selected};selectionKind='cells';extraSelections=[];}
  }
  const master=!referenceId&&isMasterSheet(book,s),tableRows=master?new Set(allTables(book).filter(table=>table.sheet===s.id).flatMap(table=>[table.header,...table.rows])):undefined;
  const masterEnd=master?(calendarPlan?rows.filter(row=>!calendarTail.includes(row.i)):rows.filter(row=>tableRows!.has(row.id))).at(-1):undefined;
  if(masterBottomPending){
    masterBottomPending=false;
    if(masterEnd){selected.r=masterEnd.i;anchor={...selected};selectionKind='cells';extraSelections=[];scrollTarget={row:selected.r,contextRows:0,align:'bottom',afterRows:2};}
  }
  const b=bounds();
  navigationRows=rows.map(r=>r.i);navigationColumns=columns.map(c=>c.i);
  const groups=s.groups.filter(g=>(!g.table||allTables(book).some(table=>table.id===g.table&&table.sheet===s.id))&&(!view||g.members.some(id=>(g.axis==='row'?view.rows:view.columns).includes(id))));
  const sheetGroups=groups.filter(g=>!g.table);
  const tree=s.outlineView?.tree??true,hints=s.outlineView?.plainGroupHints!==false,outlines=outlineGroups(sheetGroups),gutter=outlineGutter(outlines,rows.map(r=>r.id),tree,s.rows.length,hints);
  const hasMasterChevron=groups.some(group=>group.kind==='summary');
  const firstColumn=columns[0],rowLayouts=constantSummaryRowLayout(sheetGroups,rows.map(r=>r.id),tree);
  const tableRowLayouts=new Map(sheetTables.filter(({owner})=>groups.some(group=>group.table===owner.id&&group.kind==='summary'&&group.axis==='row')).flatMap(({owner,rows:ownedRows,columns:ownedColumns})=>{
    const column=columns.find(column=>ownedColumns.has(column.id)&&groupProjection!.display(owner.header,column.id));
    if(!column)return[];
    const shownRows=rows.filter(row=>ownedRows.has(row.id)&&groupProjection!.display(row.id,column.id)).map(row=>row.id);
    return[[owner.id,{column:column.id,rows:constantSummaryRowLayout(groups.filter(group=>group.table===owner.id),shownRows,tree)}] as const];
  }));
  const tableInsets=new Map<string,number>();
  for(const layout of tableRowLayouts.values())tableInsets.set(layout.column,Math.max(tableInsets.get(layout.column)??0,...[...layout.rows.values()].map(row=>row.inset)));
  const rowById=new Map(rows.map(row=>[row.id,row])),columnById=new Map(columns.map(column=>[column.id,column]));
  const sourceRowIndices=new Map(s.rows.map((row,i)=>[row.id,i])),sourceColumnIndices=new Map(s.columns.map((column,i)=>[column.id,i]));
  const hypotheticalStyle=getHypotheticalStyle(book);
  const tableRightEdges=new Set<string>(),tableBottomEdges=new Set<string>();
  for(const {rows:rowIds,columns:columnIds,hiddenRows,hiddenColumns}of sheetTables){
    const tableRows=rows.filter(row=>rowIds.has(row.id)&&!hiddenRows.has(row.id)),tableColumns=columns.filter(column=>columnIds.has(column.id)&&!hiddenColumns.has(column.id));
    const lastRow=tableRows.at(-1),lastColumn=tableColumns.at(-1);
    if(!lastRow||!lastColumn)continue;
    for(const row of tableRows)tableRightEdges.add(key(row.id,lastColumn.id));
    for(const column of tableColumns)tableBottomEdges.add(key(lastRow.id,column.id));
  }
  const columnSummaries=new Map<string,number>();
  for(const entry of outlines.filter(e=>e.group.axis==='column'&&e.group.kind==='summary')){
    const id=entry.group.members[0];columnSummaries.set(id,(columnSummaries.get(id)??0)+1);
  }
  const columnHints=new Map<string,number>(),visibleColumns=columns.map(c=>c.id);
  if(hints)for(const group of sheetGroups.filter(g=>g.axis==='column'&&g.kind!=='summary')){
    const id=precedingGroupMember(s,group,visibleColumns);
    if(id)columnHints.set(id,(columnHints.get(id)??0)+1);
  }
  let hasColumnControls=false;const minimumColumnWidths=new Map<string,number>();
  for(const column of columns){
    const controls=columnHints.get(column.id)??0;let minimum=0;
    if(controls){hasColumnControls=true;minimum=20+controls*52;}
    const rowInset=(column.id===firstColumn?.id?Math.max(0,...[...rowLayouts.values()].map(row=>row.inset)):0)+(tableInsets.get(column.id)??0);
    const summaryInset=(columnSummaries.get(column.id)??0)*24,masterInset=hasMasterChevron&&column.id===firstColumn?.id?24:0;
    const firstRowInset=(column.id===firstColumn?.id?rowLayouts.get(rows[0]?.id)?.inset??0:0)+Math.max(0,...[...tableRowLayouts.values()].filter(layout=>layout.column===column.id).map(layout=>layout.rows.get(rows[0]?.id)?.inset??0));
    if(rowInset||summaryInset||masterInset)minimum=Math.max(minimum,Math.max(rowInset+summaryInset,firstRowInset+summaryInset+masterInset)+32);
    minimumColumnWidths.set(column.id,minimum);column.width=Math.max(column.width??145,minimum);
  }
  const columnOwners=groupProjection.columnLayouts,columnSources=new Map(columnOwners.flatMap(plan=>[...plan.rows].map(row=>[row,plan.sourceColumns] as const)));
  const planColumns=()=>gridColumnLayout(columns,columnOwners,(row,column)=>columnSources.get(row)!.get(column));
  let columnLayout=planColumns();
  validateGridColumnLayout=()=>{
    const stored=new Set(s.columns.map(column=>column.id)),displayed=new Set(columns.map(column=>column.id));
    if(!allSheets(book).includes(s)||columns.some(column=>!stored.has(column.id)))return;
    const current=s.columns.filter(column=>displayed.has(column.id)).map(column=>({...column,width:Math.max(column.width??145,minimumColumnWidths.get(column.id)??0)}));
    const projection=tableGroupProjection(book,s,rows.map(row=>row.id),current.map(column=>column.id),hiddenTables);
    const sources=new Map(projection.columnLayouts.flatMap(plan=>[...plan.rows].map(row=>[row,plan.sourceColumns] as const)));
    gridColumnLayout(current,projection.columnLayouts,(row,column)=>sources.get(row)!.get(column));
  };
  const hasPlainColumnControls=hints&&groups.some(group=>group.axis==='column'&&group.kind!=='summary');
  const columnHeaderHeight=(hasColumnControls?40:35)+(hasPlainColumnControls?28:0);
  const estimatedHeaderHeight=columnHeaderHeight;
  if(groupMenuSheet!==viewKey){groupMenuOpen=false;groupMenuSheet=viewKey;}
  const pinOffsets=new Map<string,number>(),pinRightOffsets=new Map<string,number>();let pinLeft=gutter,pinRight=0;
  for(const c of columns)if(pins.includes(c.id)){pinOffsets.set(c.id,pinLeft);pinLeft+=c.width??145;}
  for(const c of [...columns].reverse())if(pins.includes(c.id)){pinRightOffsets.set(c.id,pinRight);pinRight+=c.width??145;}
  const pinnedStyle=(id:string,header=false)=>pinOffsets.has(id)?`position:sticky;left:${pinOffsets.get(id)}px;right:${pinRightOffsets.get(id)}px;z-index:${header?6:3};`:'';
  const cellPinnedStyle=(row:string,slot:string,source:string)=>{
    if(!columnSources.has(row))return pinnedStyle(source);
    const pin=columnLayout.pin(row,slot);
    return pin?`position:sticky;left:${gutter+pin.left}px;right:${pin.right}px;z-index:3;`:'';
  };
  const layout=new RowViewport(rows.map(r=>measuredRowHeights.get(r.id)??(r.height?r.height*4/3:33)));
  const pinnedRowIds=new Set(pinnedRows.get(s.id)??[]);
  const pinnedRowPositions=rows.flatMap((row,i)=>pinnedRowIds.has(row.id)?[i]:[]);
  const visiblePinnedRows=(height:number)=>{
    const visible:number[]=[];let used=0;
    for(const position of pinnedRowPositions){if(used>=height)break;visible.push(position);used+=layout.heights[position];}
    return visible;
  };
  const rowPinStyles=(positions:number[])=>{
    const styles=new Map<number,string>();let top=estimatedHeaderHeight,bottom=0;
    for(const position of [...positions].reverse()){styles.set(position,`bottom:${bottom}px;`);bottom+=layout.heights[position];}
    for(const position of positions){styles.set(position,`position:sticky;top:${top}px;${styles.get(position)}z-index:4;`);top+=layout.heights[position];}
    return styles;
  };
  let vertical=sameSheet?previousGrid?.scrollTop??0:0;
  if(previousViewport&&rows.length){
    const exact=rows.findIndex(row=>row.id===previousViewport.row),next=rows.findIndex(row=>row.i>=previousViewport.index),at=exact>=0?exact:next>=0?next:rows.length-1;
    vertical=layout.offsets[at]+Math.min(previousViewport.offset,layout.heights[at]-1);
  }
  let bottomRow:number|undefined;
  const target=typeof scrollTarget==='object'?scrollTarget.row:scrollTarget??(!options?.preserveViewport&&renderedTarget!==`${s.id}:${selected.r}`?selected.r:undefined);
  if(target!==undefined){
    const display=groupProjection.display(s.rows[target]?.id,s.columns[selected.c].id),displayIndex=display?s.rows.findIndex(row=>row.id===display.row):target;
    const exact=rows.findIndex(r=>r.i===displayIndex),position=exact>=0?exact:rows.findIndex(r=>r.i>=displayIndex),at=position<0?rows.length-1:position,top=layout.offsets[Math.max(0,at)],height=previousGrid?.clientHeight??innerHeight-180;
    if(typeof scrollTarget==='object'&&scrollTarget.align==='nearest'){
      const owner=cellTable(rows[at]?.id,s.columns[selected.c].id),header=rows.findIndex(row=>row.id===owner?.header);
      const sticky=header>=0&&header<at?layout.heights[header]:0,end=top+(layout.heights[at]??33);
      if(top<vertical+sticky)vertical=Math.max(0,top-sticky);
      else if(end>vertical+height-estimatedHeaderHeight)vertical=Math.max(0,end+estimatedHeaderHeight-height);
    }else if(typeof scrollTarget==='object'&&scrollTarget.align==='bottom'){
      const end=Math.min(rows.length-1,at+(scrollTarget.afterRows??0));
      bottomRow=rows[end]?.i;vertical=Math.max(0,layout.offsets[end+1]+estimatedHeaderHeight-height);
    }else if(!sameSheet||scrollTarget!==undefined||top<vertical||top+(layout.heights[at]??33)>vertical+height-estimatedHeaderHeight)vertical=layout.offsets[Math.max(0,at-(typeof scrollTarget==='object'?scrollTarget.contextRows:0))];
  }
  scrollTarget=undefined;renderedSheet=viewKey;renderedTarget=`${s.id}:${selected.r}`;
  const t = view?.table??tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id);
  if(selectionKind==='cells')selectionTable=t?.id;
  const scroll = document.querySelector('#grid-scroll')?.scrollLeft ?? 0;
  const html = `
    <header class="app-header">
      <div class="workbook-heading"><span id="save-state" class="save-state" role="status">${esc(status)}</span></div>
      <div class="save-area"><button id="sync-review" hidden title="Compare versions for merge conflict">Compare</button><button data-action="file" aria-label="Recovery" title="Import Excel, export and browser-local recovery">Recovery</button></div>
    </header>
    <div id="error" role="alert" class="error" ${error?'':'hidden'}><span class="error-message">${esc(error)}</span><button type="button" class="error-dismiss" aria-label="Dismiss error" title="Dismiss error">${toolbarIcon('close')}</button></div>
    ${workbookToolbarHtml({referenceId,ingredients:isIngredientsSheet(s),master,meals:isMealsSheet(s),undo,redo,mealPanel,cooking:!!s.cooking||allTables(book).some(table=>table.sheet===s.id&&['meals','frozenmeals23'].includes(table.name.trim().toLowerCase())),frozenMeals:!s.cooking&&allTables(book).some(table=>table.sheet===s.id&&table.name.trim().toLowerCase()==='frozenmeals23'),cookingOpen:cookingVisible,current,pins,hypotheticalStyle,showHypothetical,arrangingToolbar,esc})}
    <div class="meal-log-workspace"><div class="meal-log-slot"></div><div class="meal-log-spreadsheet">
    <form class="formula-bar" id="formula-form"><span class="address">${letters(selected.c)}${selected.r+1}</span><span class="fx">fx</span><textarea id="formula" rows="1" aria-label="Cell value or formula" autocomplete="off" autocapitalize="off" spellcheck="false">
${esc(draft??inputText(current()))}</textarea><button type="button" class="icon-button touch-dropdown-toggle" aria-label="Show cell choices" aria-expanded="false" hidden><span class="format-caret">${dropdownArrowHtml}</span></button>${touchNavigationButtonsHtml()}<span id="calculation-state"></span></form>
    ${view&&(view.error||referenceNotice)?`<div class="reference-notice" id="reference-notice" role="${view.error?'alert':'status'}">${esc(view.error||referenceNotice)}</div>`:''}
    <div class="grid-shell"><div id="grid-scroll" class="grid-scroll" tabindex="0" aria-label="Spreadsheet, use arrow keys to navigate">
    <table class="grid spreadsheet-grid option-a-outline ${tree?'tree-outline ':''}${hasPlainColumnControls?'plain-column-controls ':''}selection-${selectionKind} ${touchSelection?'touch-select':''}" role="grid" aria-label="${esc(activeReference()?.name??s.name)}" aria-rowcount="${s.rows.length}" aria-colcount="${s.columns.length}" style="--outline-gutter:${gutter}px;--column-header-height:${columnHeaderHeight}px;--grid-insert-width:${columns.reduce((w,c)=>w+(c.width??145),gutter)}px;--grid-insert-height:${layout.offsets.at(-1)!+estimatedHeaderHeight}px"><colgroup><col style="width:${gutter}px">${columnLayout.widths.map(width=>`<col style="width:${width}px">`).join('')}</colgroup>
    <thead><tr><th class="corner"><div class="table-selection-control" role="group" aria-label="Table selection"><button type="button" data-action="table-selection" aria-label="Table-constrained header selection" aria-pressed="${tableSelectionMode}"></button><button type="button" id="table-selection-target" aria-label="Table selection target"></button></div><button class="boundary-control first-column" data-insert-column="0" aria-label="Insert column before A">+</button></th>${columns.map(c=>`<th data-col="${c.i}" colspan="${columnLayout.sheet(c.id).colspan}" style="${pinnedStyle(c.id,true)}" class="${c.i>=b.c1&&c.i<=b.c2?'column-selected ':''}${movingColumns?'move-target':''}" title="Double-click to rename column"><span class="column-index">${letters(c.i)}</span><span>${esc(t?.columns.find(x=>x.column===c.id)?.name??c.label)}</span><button class="move-control" data-move-column="${c.i}" draggable="true" aria-label="Move selected columns" title="Drag, or tap then tap a destination boundary">${grip(true)}</button><button class="boundary-control" data-insert-column="${c.i+1}" aria-label="${movingColumns?'Move columns':'Insert column'} after ${letters(c.i)}">+</button><button class="resize-edge resize-column" data-resize-column="${c.i}" aria-label="Resize column ${letters(c.i)}" title="Drag to resize; double-click to fit"></button></th>`).join('')}</tr></thead>
    <tbody></tbody></table></div></div>
    <div class="grid-footer">
      <div class="navigator">${referenceId?'':`<button data-action="page-mode" aria-pressed="${pageConfig?.mode==='calendar'}" title="Switch between one page and calendar date pages">${pageConfig?.mode==='calendar'?datePagesIcon:onePageIcon}<span>${pageConfig?.mode==='calendar'?'Date pages':'One page'}</span></button>`}${calendarPlan?`<button data-action="top" aria-label="Jump to top">${navigationIcon('up')} Top</button><button data-action="bottom" aria-label="Jump to bottom">${navigationIcon('down')} Bottom</button><button data-action="newest-date-page" aria-label="Newest date page" title="Newest date page" ${datePage===0&&!master?'disabled':''}>${navigationIcon('newest')}</button><button data-action="prev" aria-label="Newer dates" title="Newer dates">${navigationIcon('previous')}</button><button class="date-page-label" data-action="date-range" aria-label="Choose date page" title="${datePage===calendarPlan.pages.length?'Choose a dated page':`Page ${datePage+1} of ${calendarPlan.pages.length} — choose a date`}" ${calendarPlan.ranges.length?'':'disabled'}>${datePage===calendarPlan.pages.length?'Undated':`${displayExcelDate(calendarPlan.ranges[datePage].start)}–${displayExcelDate(calendarPlan.ranges[datePage].end)}`}</button><button data-action="next" aria-label="Older dates" title="Older dates">${navigationIcon('next')}</button>${calendarPlan.unassigned.length&&datePage!==calendarPlan.pages.length?`<button data-action="unassigned-date-rows" title="Records without assigned dates">Undated (${calendarPlan.unassigned.length})</button>`:''}`:`<button data-action="top" aria-label="Jump to top">${navigationIcon('up')} Top</button><button data-action="bottom">${navigationIcon('down')} Bottom</button>`}</div>
      <div><button class="selection-count" data-action="range" title="Select a cell range, including on mobile">${selectionCount(selectedRanges)} cells</button><span id="selection-scope-label"></span></div>
    </div>
    </div></div><footer class="sheet-bar" aria-label="${referenceId?'Dropdown sources':'Workbook sheets'}">${referenceId?referenceTabsHtml():workbookTabsHtml()}<div class="tab-actions"><button type="button" data-action="${referenceId?'reference-settings':'sheet-settings'}" title="${referenceId?'Dropdown settings':'Sheet settings'}" aria-label="${referenceId?'Dropdown settings':'Sheet settings'}">${toolbarIcon('settings')}</button></div><button class="reference-manager" data-action="references" title="Dropdown sources" aria-label="DD">${toolbarIcon('references')}</button></footer>`;
  const workspace=root.querySelector<HTMLElement>(':scope > .meal-log-workspace');
  const slot=workspace?.querySelector<HTMLElement>(':scope > .meal-log-slot');
  if(visiblePanel&&workspace&&visiblePanel.element.parentElement===slot){
    const content=document.createElement('template');content.innerHTML=html;
    const nextWorkspace=content.content.querySelector('.meal-log-workspace')!;
    // Replacing or moving the workspace would disconnect the live panel again.
    workspace.querySelector(':scope > .meal-log-spreadsheet')!.replaceWith(nextWorkspace.querySelector('.meal-log-spreadsheet')!);
    for(const node of [...root.childNodes])if(node!==workspace)node.remove();
    while(content.content.firstChild&&content.content.firstChild!==nextWorkspace)root.insertBefore(content.content.firstChild,workspace);
    while(nextWorkspace.nextSibling)root.append(nextWorkspace.nextSibling);
  }else root.innerHTML=html;
  disposeDetachedCellTextEditors();
  if(mealPanel&&mealVisible){
    const target=root.querySelector('.meal-log-slot')!;
    if(mealPanel.element.parentElement!==target)target.append(mealPanel.element);
    if(mealPanel.tab==='table')mealPanel.restoreScroll();
    mealPanel.refresh();mealPanel.restoreScroll();
    if(!sameSheet&&retainedPanelScroll===undefined&&mealPanel.tab==='table')mealPanel.tableLast();
  }
  if(cookingPanel&&cookingVisible){
    const target=root.querySelector('.meal-log-slot')!;
    if(cookingPanel.element.parentElement!==target)target.append(cookingPanel.element);
    cookingPanel.refresh();
  }
  for(const {element,top,left}of retainedPanelScroll??[])if(element.isConnected){element.scrollTop=top;element.scrollLeft=left;}
  const grid=root.querySelector<HTMLElement>('#grid-scroll')!,body=grid.querySelector('tbody')!;
  captureViewport=()=>{const at=layout.at(grid.scrollTop),row=rows[at];return row?{row:row.id,index:row.i,offset:grid.scrollTop-layout.offsets[at]}:undefined;};
  grid.dataset.firstRow=String(rows[0]?.i??0);grid.dataset.firstColumn=String(columns[0]?.i??0);
  groupControls=mountGroupControls({sheet:s,groups,tables:allTables(book),grid,rows:rows.map(r=>r.id),columns:columns.map(c=>c.id),projection:groupProjection,rowLayouts,tableRowLayouts,tree,hints,menuOpen:groupMenuOpen,setMenuOpen:open=>{groupMenuOpen=open;},
    change:(label,fn,scope)=>commitDraft()&&mutateMetadata(label,fn,scope.view?[[...sheetPath(s),'outlineView']]:scope.groups!.map(group=>[...sheetPath(s),'groups',s.groups.indexOf(group),'collapsed'])),refuse:flash,value:(row,column)=>cellText(getCell(s,row,column),s,sourceRowIndices.get(row)!,sourceColumnIndices.get(column)!),selectAll:()=>{void action('select-all');},manage:openGroups,scope:()=>({enabled:tableSelectionMode,table:selectionScope??tableSelectionTarget}),menuButton:root.querySelector<HTMLButtonElement>('.toolbar .group-menu-button')!});
  const headerHeight=grid.querySelector('thead')!.getBoundingClientRect().height;
  stickyTableHeaders=mountStickyTableHeaders({grid,sheet:s,tables:view?.table?[view.table]:allTables(book),rows:rows.map((row,i)=>({id:row.id,get start(){return layout.offsets[i];},get end(){return layout.offsets[i+1];}})),display:groupProjection.display,columnGeometry:(row,column)=>{const slot=groupProjection!.display(row,column);return slot?{...columnLayout.cell(slot.row,slot.column),pin:columnSources.has(slot.row)?columnLayout.pin(slot.row,slot.column):pinOffsets.has(column)?{left:pinOffsets.get(column)!-gutter,right:pinRightOffsets.get(column)!}:undefined}:undefined;},masked:maskedCell,masterControl:groupControls.masterControl,select:(row,column,edit)=>{
    if(!commitDraft())return;extraSelections=[];selected={r:s.rows.findIndex(item=>item.id===row),c:s.columns.findIndex(item=>item.id===column)};anchor={...selected};selectionKind='cells';refreshSelection();if(edit)renameSelectedColumn();
  }});
  viewportSelectionTables=(tables,axis)=>{
    const positions=axis==='column'?new Map(rows.map((row,i)=>[row.id,{start:layout.offsets[i],end:layout.offsets[i+1]}])):
      new Map(columns.flatMap(column=>{
        const header=grid.querySelector<HTMLElement>(`thead [data-col="${column.i}"]`);
        if(!header)return[];
        const rect=header.getBoundingClientRect();return[[column.id,{start:rect.left,end:rect.right}] as const];
      }));
    const viewport=axis==='column'?{start:grid.scrollTop,end:grid.scrollTop+grid.clientHeight-headerHeight}:
      {start:grid.querySelector('.corner')!.getBoundingClientRect().right,end:grid.getBoundingClientRect().left+grid.clientWidth};
    const nearest=nearestHeaderTables(tables,axis,positions,viewport);
    return nearest.length?nearest:tables;
  };
  let lastStart=-1,lastEnd=-1,rowMarkup:string[]=[];
  const rowPositions=new Map(rows.map((row,index)=>[row.i,index]));
  measureEditedRow=editor=>{
    const row=editor.closest<HTMLElement>('tr[data-row]'),position=row?rowPositions.get(Number(row.dataset.row)):undefined;
    if(!grid.isConnected||!row||position===undefined||lastStart<0)return;
    const height=row.getBoundingClientRect().height;
    if(height<=0||Math.abs(layout.heights[position]-height)<=.1)return;
    const anchorIndex=layout.at(grid.scrollTop),anchorOffset=grid.scrollTop-layout.offsets[anchorIndex];
    layout.heights[position]=height;measuredRowHeights.set(rows[position].id,height);layout.rebuild();
    body.querySelectorAll<HTMLElement>('[data-spacer="before"] td').forEach(cell=>cell.style.height=layout.offsets[lastStart]+'px');
    body.querySelectorAll<HTMLElement>('[data-spacer="after"] td').forEach(cell=>cell.style.height=(layout.offsets.at(-1)!-layout.offsets[lastEnd])+'px');
    grid.querySelector<HTMLElement>('.grid')!.style.setProperty('--grid-insert-height',layout.offsets.at(-1)!+headerHeight+'px');
    grid.scrollTop=layout.offsets[anchorIndex]+anchorOffset;
  };
  const spacerCells=(height:number)=>Array.from({length:Math.ceil((columnLayout.widths.length+1)/1000)},(_,index)=>`<td colspan="${Math.min(1000,columnLayout.widths.length+1-index*1000)}" style="height:${height}px;padding:0;border:0;line-height:0;font-size:0"></td>`).join('');
  const columnTailCells=(row:string)=>(columnLayout.tail(row)?.spans??[]).map(span=>`<td class="compacted-empty" data-column-tail="${row}" colspan="${span}" aria-hidden="true"></td>`).join('');
  const spacer=(height:number,position:string,start:number,end:number)=>`<tr class="virtual-spacer" aria-hidden="true" data-spacer="${position}" data-start="${start}" data-end="${end}">${spacerCells(height)}</tr>`;
  paintGridColumnResize=(id,size)=>{
    const column=columns.find(column=>column.id===id);if(!column)throw Error('The resized column is no longer displayed.');
    const width=Math.max(size,minimumColumnWidths.get(id)??0),next=gridColumnLayout(columns.map(column=>column.id===id?{...column,width}:column),columnOwners,(row,column)=>columnSources.get(row)!.get(column));
    column.width=width;columnLayout=next;
    grid.querySelector('colgroup')!.innerHTML=`<col style="width:${gutter}px">${columnLayout.widths.map(width=>`<col style="width:${width}px">`).join('')}`;
    pinOffsets.clear();pinRightOffsets.clear();let left=gutter,right=0;
    for(const column of columns)if(pins.includes(column.id)){pinOffsets.set(column.id,left);left+=column.width??145;}
    for(const column of [...columns].reverse())if(pins.includes(column.id)){pinRightOffsets.set(column.id,right);right+=column.width??145;}
    for(const header of grid.querySelectorAll<HTMLTableCellElement>('thead [data-col]')){
      const column=s.columns[Number(header.dataset.col)];header.colSpan=columnLayout.sheet(column.id).colspan;
      if(pinOffsets.has(column.id)){header.style.left=pinOffsets.get(column.id)+'px';header.style.right=pinRightOffsets.get(column.id)+'px';}
    }
    for(const cell of body.querySelectorAll<HTMLTableCellElement>('td[data-display-c]')){
      const row=s.rows[Number(cell.dataset.displayR)],column=s.columns[Number(cell.dataset.displayC)];
      cell.colSpan=columnLayout.cell(row.id,column.id).colspan;
      const source=s.columns[Number(cell.dataset.c)];
      if(source?.pinned){const pin=columnSources.has(row.id)?columnLayout.pin(row.id,column.id):{left:pinOffsets.get(source.id)!-gutter,right:pinRightOffsets.get(source.id)!};if(pin){cell.style.left=gutter+pin.left+'px';cell.style.right=pin.right+'px';}}
    }
    for(const row of body.querySelectorAll<HTMLTableRowElement>('tr[data-row]')){
      const tails=row.querySelectorAll<HTMLTableCellElement>('td[data-column-tail]'),id=tails[0]?.dataset.columnTail;
      if(id){tails.forEach(tail=>tail.remove());row.insertAdjacentHTML('beforeend',columnTailCells(id));}
    }
    for(const row of body.querySelectorAll<HTMLElement>('[data-spacer]'))row.innerHTML=spacerCells(layout.offsets[Number(row.dataset.end)]-layout.offsets[Number(row.dataset.start)]);
    for(const input of body.querySelectorAll<HTMLInputElement>('[data-append-column]'))input.closest('td')!.colSpan=columnLayout.sheet(input.dataset.appendColumn!).colspan;
    grid.querySelector<HTMLElement>('.grid')!.style.setProperty('--grid-insert-width',columns.reduce((total,column)=>total+(column.width??145),gutter)+'px');
    stickyTableHeaders?.draw();groupControls?.drawRows();selectionHandles?.refresh();
  };
  let relationshipBook:Workbook|undefined,linkedMeals:Table|undefined,linkedIngredients:Table|undefined;
  let linkedFood:string|undefined,linkedWeight:string|undefined,linkedName:string|undefined,mealName:string|undefined;
  const amountLinks=new Map<string,IngredientAmountLink>(),mealLinks=new Map<string,MealIngredientLink>(),ingredientIndicators=new Map<string,string>();
  const formulaTitles=new Map<Ast,string>();
  let formulaRevision=book.revision;
  const formulaTitle=(ast:Ast)=>{
    let title=formulaTitles.get(ast);
    if(title===undefined){title=displayFormula(ast,book);formulaTitles.set(ast,title);}
    return title;
  };
  const draw=(initialTop?:number,force=false,reuseRows=false)=>{
    if(!grid.isConnected)return;
    const top=initialTop??grid.scrollTop,window=layout.window(top,Math.max(100,grid.clientHeight-headerHeight));
    page=Math.floor((rows[layout.at(top)]?.i??0)/60);
    grid.dataset.firstRow=String(view?layout.at(top):rows[layout.at(top)]?.i??0);
    if(calendarPlan){
      root.querySelector<HTMLButtonElement>('[data-action="prev"]')!.disabled=datePage<=0;
      root.querySelector<HTMLButtonElement>('[data-action="next"]')!.disabled=datePage>=calendarPlan.pages.length-1;
    }
    const sameWindow=window.start===lastStart&&window.end===lastEnd;
    if(sameWindow&&initialTop===undefined&&!force)return;
    const reuseGroupGeometry=initialTop===undefined&&!force&&draft===undefined&&!resizing&&!movingRows&&!movingColumns&&formulaRevision===book.revision&&relationshipBook===book;
    if(force||formulaRevision!==book.revision){formulaTitles.clear();formulaRevision=book.revision;}
    lastStart=window.start;lastEnd=window.end;engine.beginPass();
    const active=document.activeElement,wasInline=active instanceof HTMLTextAreaElement&&active.classList.contains('cell-inline-editor'),caret=wasInline?[active.selectionStart,active.selectionEnd]:undefined,b=bounds(),ranges=currentSelections();
    const visiblePins=visiblePinnedRows(grid.clientHeight-headerHeight);
    const positions=[...new Set([...visiblePins,...Array.from({length:window.end-window.start},(_,i)=>window.start+i)])].sort((a,b)=>a-b),rowPins=rowPinStyles(visiblePins);
    const copiedRows=new Set(copied?.sheet===s.id?copied.rows:[]),copiedColumns=new Set(copied?.sheet===s.id?copied.columns:[]);
    const copyOrigins=copied?.outlineOrigins??copied?.origins;
    const copiedOrigins=copied?.sheet===s.id&&copyOrigins?new Set(copyOrigins.flatMap(row=>row.map(origin=>key(origin.row,origin.column)))):undefined;
    if(relationshipBook!==book){
      relationshipBook=book;
      const relationships=book.ingredientRelationships,relationshipTables=relationships?allTables(book):[];
      linkedMeals=relationships&&relationshipTables.find(table=>table.id===relationships.meals);
      linkedIngredients=relationships&&relationshipTables.find(table=>table.id===relationships.ingredients);
      linkedFood=linkedMeals?.columns.find(column=>column.id===relationships?.target.food)?.column;
      linkedWeight=linkedMeals?.columns.find(column=>column.id===relationships?.target.weight)?.column;
      linkedName=linkedIngredients?.columns.find(column=>column.id===relationships?.origin.food)?.column;
      mealName=linkedMeals?.columns.find(column=>column.name.toLowerCase()==='meal')?.column;
      formulaTitles.clear();
      amountLinks.clear();mealLinks.clear();ingredientIndicators.clear();
      for(const link of relationships?.ingredientLinks??[])amountLinks.set(link.row,link);
      for(const link of relationships?.mealIngredients??[])mealLinks.set(link.ingredient,link);
    }
    const nextRows=positions.map((position,index)=>{
      const slotRow=rows[position],r=slotRow,rowNumber=view?position+1:r.i+1,textWidths=new Map<string,number>();
      const rowStyle=`${r.height?`--row-height:${r.height*4/3}px;`:''}${rowPins.get(position)??''}`;
      let blankWidth=0;
      for(let i=columns.length-1;i>=0;i--){
        const column=columns[i],source=groupProjection!.source(slotRow.id,column.id);
        const nextSource=i<columns.length-1?groupProjection!.source(slotRow.id,columns[i+1].id):undefined;
        if(source&&!!columnById.get(source.column)?.pinned!==!!(nextSource&&columnById.get(nextSource.column)?.pinned))blankWidth=0;
        if(!source||maskedCell(source.row,source.column)){blankWidth=0;continue;}
        const cell=getCell(s,source.row,source.column);
        if(cell.formula||cell.binding||cell.value!==null&&cell.value!==undefined&&cell.value!==''){
          if(blankWidth)textWidths.set(column.id,blankWidth+columnLayout.cell(slotRow.id,column.id).width);
          blankWidth=0;
        }else blankWidth+=columnLayout.cell(slotRow.id,column.id).width;
      }
      return`<tr data-row="${r.i}"${rowStyle?` style="${rowStyle}"`:''} class="${activeReference()?.archivedRows.includes(r.id)?'archived ':''}${r.status&&r.status!=='real'?r.status:''}"><th data-row-select="${r.i}" class="${r.i>=b.r1&&r.i<=b.r2?'row-selected':''}"><span class="row-index">${rowNumber}</span>${editableReference()&&(!view||r.id!==view.table?.header)?`<button class="row-move-control" data-move-row="${r.i}" draggable="true" aria-label="Move row ${rowNumber}" title="Drag row, or tap then tap destination">${grip(false)}</button>`:''}<button class="boundary-control row-boundary" data-insert-row="${r.i+1}" aria-label="${movingRows?'Move rows':'Insert row'} after ${rowNumber}">+</button>${index===0||view&&r.id===view.table?.rows[0]?`<button class="boundary-control row-start" data-insert-row="${r.i}" aria-label="Insert row before ${rowNumber}">+</button>`:''}<button class="resize-edge resize-row" data-resize-row="${r.i}" aria-label="Resize row ${rowNumber}" title="Drag to resize; double-click to fit"></button></th>${columns.map(slotColumn=>{
      const source=groupProjection!.source(slotRow.id,slotColumn.id),display=`data-display-r="${slotRow.i}" data-display-c="${slotColumn.i}" colspan="${columnLayout.cell(slotRow.id,slotColumn.id).colspan}"`;
      if(!source)return columnLayout.cell(slotRow.id,slotColumn.id).colspan?`<td ${display} class="compacted-empty" aria-hidden="true"></td>`:'';
      const r=rowById.get(source.row)!,c=columnById.get(source.column)!,owner=cellTable(r.id,c.id),tableLayout=owner?tableRowLayouts.get(owner.id):undefined;
      const paint=selectionPaintPosition(r.i,c.i,slotRow.i,slotColumn.i);
      const cell=getCell(s,r.id,c.id),val=cellText(cell,s,r.i,c.i),header=owner?.header===r.id,inSelection=ranges.some(b=>paint.r>=b.r1&&paint.r<=b.r2&&paint.c>=b.c1&&paint.c<=b.c2),copying=copiedOrigins?copiedOrigins.has(key(r.id,c.id)):copiedRows.has(r.id)&&copiedColumns.has(c.id);
      const exercise=exerciseCellReader(r.id,c.id),wrap=cellWrapReader(r.id,c.id),textWidth=!wrap&&val!==''&&typeof scalar(engine.cell(s.id,r.id,c.id))==='string'?textWidths.get(slotColumn.id):undefined;
      const inset=(c.id===firstColumn?.id?rowLayouts.get(r.id)?.inset??0:0)+(tableLayout?.column===c.id?tableLayout.rows.get(r.id)?.inset??0:0)+(r.id===rows[0]?.id?(columnSummaries.get(c.id)??0)*24:0)+(hasMasterChevron&&slotRow.id===rows[0]?.id&&slotColumn.id===firstColumn?.id?24:0);
      const rowTagged=rowHypo(r.id,c.id),columnTagged=columnHypo(r.id,c.id);
      const firstOwnedColumn=owner?firstOwned.get(owner.id)?.column:firstColumn?.id;
      const firstOwnedRow=owner?firstOwned.get(owner.id)?.row:rows[0]?.id;
      const tagged=rowTagged&&c.id===(hypotheticalRows.has(r.id)?firstColumn?.id:firstOwnedColumn)||columnTagged&&r.id===(hypotheticalColumns.has(c.id)?rows[0]?.id:firstOwnedRow);
      const treatment=rowTagged?hypotheticalStyle.rows:columnTagged?hypotheticalStyle.columns:undefined;
      const badge=tagged&&treatment?.badge?`<span class="hypothetical-badge" style="${hypotheticalBadgeCss(treatment)}" role="img" aria-label="${esc(hypotheticalStyle.label)}" title="${esc(hypotheticalStyle.label)}">${toolbarIcon('hypothetical-badge')}</span>`:'';
      let ingredientIndicator='';
      const amountLink=s.id===linkedMeals?.sheet&&c.id===linkedWeight?amountLinks.get(r.id):undefined;
      const mealLink=s.id===linkedIngredients?.sheet&&c.id===linkedName?mealLinks.get(r.id):undefined;
      if(amountLink){
        const cached=ingredientIndicators.get(key(r.id,c.id));
        if(cached!==undefined)ingredientIndicator=cached;
        else{
          const label=linkedFood?scalar(engine.cell(s.id,amountLink.base,linkedFood)):undefined;
          ingredientIndicator=ingredientLinkButton(typeof label==='string'&&label.trim()?label:'Base ingredient unavailable',r.id).outerHTML;
          ingredientIndicators.set(key(r.id,c.id),ingredientIndicator);
        }
      }else if(mealLink){
        const cached=ingredientIndicators.get(key(r.id,c.id));
        if(cached!==undefined)ingredientIndicator=cached;
        else{
          const label=mealName&&linkedMeals?scalar(engine.cell(linkedMeals.sheet,mealLink.meal,mealName)):undefined;
          ingredientIndicator=ingredientLinkButton(typeof label==='string'&&label.trim()?label:'Source meal unavailable',r.id,mealLink.meal).outerHTML;
          ingredientIndicators.set(key(r.id,c.id),ingredientIndicator);
        }
      }
      return `<td tabindex="-1" data-r="${r.i}" data-c="${c.i}" ${display}${textWidth?' data-text-overflow':''} class="${exercise?'exercise-cell ':''}${maskedCell(r.id,c.id)?'scoped-hidden ':''}${tableRightEdges.has(key(r.id,c.id))?'table-right-edge ':''}${tableBottomEdges.has(key(r.id,c.id))?'table-bottom-edge ':''}${treatment?`hypothetical-cell ${treatment.fillOpacity>0?'has-hyp-fill ':''}${treatment.textColor?'custom-hyp-text ':''}`:''}      ${wrap?'wrapped ':''}${inset?'summary-cell ':''}${header?'table-header ':''}${inSelection?'selected ':''}${selected.r===r.i&&selected.c===c.i?'active ':''}${copying?'copying ':''}${cell.formula?'calculated ':''}${cellDisplayError(engine,book,s.id,r.id,c.id,cell)?'cell-error ':''}${cell.binding?'linked ':''}" style="${textWidth?`--cell-text-width:${textWidth}px;`:''}${treatment?hypotheticalCss(treatment):''}${inset?`--summary-text-inset:${inset}px;`:''}${cellPinnedStyle(slotRow.id,slotColumn.id,c.id)}${cell.format?.bold?'font-weight:700;':''}${cell.format?.italic?'font-style:italic;':''}${cell.format?.underline||cell.format?.strikethrough?`text-decoration:${[cell.format?.underline?'underline':'',cell.format?.strikethrough?'line-through':''].filter(Boolean).join(' ')};`:''}${wrap?'white-space:pre-wrap;overflow-wrap:anywhere;':''}${cell.format?.background?`background-color:${esc(cell.format.background)};`:''}${cell.format?.color?`color:${esc(cell.format.color)};`:''}" title="${esc(cell.formula?formulaTitle(cell.formula):val)}"><span class="cell-display">${badge}<span class="cell-value"${treatment?` style="${hypotheticalTextCss(treatment)}"`:''}>${safeLink(cell.link??val)?`<a href="${esc(cell.link??val)}" target="_blank" rel="noopener noreferrer">${esc(val)}</a>`:esc(val)}</span></span>${ingredientIndicator}${cell.note?'<span class="note-dot" title="Cell has a note"></span>':''}${r.i===b.r2&&c.i===b.c2?'<button type="button" class="fill-handle" data-fill-handle aria-label="Drag to fill"></button>':''}</td>`;
    }).join('')}${columnTailCells(slotRow.id)}</tr>`;});
    const retained=reuseRows&&sameWindow&&draft===undefined?[...body.querySelectorAll<HTMLTableRowElement>('tr[data-row]')]:[];
    if(retained.length>0&&retained.length===nextRows.length&&rowMarkup.length===nextRows.length){
      // Recompute every visible dependency, but retain unchanged rows and their controls.
      nextRows.forEach((markup,index)=>{if(markup!==rowMarkup[index]||retained[index].querySelector('.cell-inline-editor'))retained[index].outerHTML=markup;});
      body.querySelectorAll<HTMLElement>('[data-spacer]').forEach(spacer=>{const height=layout.offsets[Number(spacer.dataset.end)]-layout.offsets[Number(spacer.dataset.start)]+'px';spacer.querySelectorAll<HTMLElement>('td').forEach(cell=>{if(cell.style.height!==height)cell.style.height=height;});});
    }else{
      let previous=0;
      body.innerHTML=nextRows.map((markup,index)=>{
        const position=positions[index],gap=index===0||position>previous?spacer(layout.offsets[position]-layout.offsets[previous],index===0?'before':`gap-${index}`,previous,position):'';
        previous=position+1;return gap+markup;
      }).join('')+spacer(layout.offsets.at(-1)!-layout.offsets[previous],'after',previous,rows.length);
    }
    disposeDetachedCellTextEditors();
    rowMarkup=nextRows;
    body.querySelector('.reference-append-row')?.remove();
    const source=activeReference();
    if(view?.table&&!view.error&&source&&!source.archived&&source.kind!=='derived'&&window.end===rows.length){
      body.insertAdjacentHTML('beforeend',`<tr class="reference-append-row"><th aria-label="New option">+</th>${columns.map(c=>`<td colspan="${columnLayout.sheet(c.id).colspan}"><input data-append-column="${c.id}" aria-label="New ${esc(view.table!.columns.find(field=>field.column===c.id)!.name)} option" value="${esc(appendDraft?.source===source.id&&appendDraft.column===c.id?appendDraft.value:'')}" autocomplete="off"></td>`).join('')}</tr>`);
      body.querySelectorAll<HTMLInputElement>('[data-append-column]').forEach(input=>{
        input.onpointerdown=e=>{if(draft!==undefined&&!commitDraft()){e.preventDefault();e.stopPropagation();}};
        input.oninput=()=>{appendDraft=input.value?{source:source.id,column:input.dataset.appendColumn!,value:input.value}:undefined;renderStatus();};
        input.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();appendDraft=undefined;input.value='';renderStatus();}else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopPropagation();const column=input.dataset.appendColumn!;if(!commitDraft())return;if(e.key==='Enter')root.querySelector<HTMLInputElement>(`[data-append-column="${column}"]`)?.focus({preventScroll:true});else{selected.c=Math.max(0,Math.min(s.columns.length-1,selected.c+(e.shiftKey?-1:1)));anchor={...selected};refreshSelection();root.querySelector<HTMLElement>('#grid-scroll')!.focus({preventScroll:true});}}};
      });
    }
    groupControls?.drawRows(reuseGroupGeometry);
    const anchorIndex=layout.at(top),anchorOffset=top-layout.offsets[anchorIndex];let resized=false;
    body.querySelectorAll<HTMLElement>('tr[data-row]').forEach((el,i)=>{
      const height=el.getBoundingClientRect().height,position=positions[i];
      if(height>0&&Math.abs(layout.heights[position]-height)>.1){layout.heights[position]=height;measuredRowHeights.set(rows[position].id,height);resized=true;}
    });
    if(resized){
      layout.rebuild();
      body.querySelectorAll<HTMLElement>('[data-spacer]').forEach(spacer=>{spacer.querySelectorAll<HTMLElement>('td').forEach(cell=>cell.style.height=layout.offsets[Number(spacer.dataset.end)]-layout.offsets[Number(spacer.dataset.start)]+'px');});
      const pins=rowPinStyles(visiblePins);positions.forEach(position=>{if(pins.has(position))body.querySelector<HTMLElement>(`tr[data-row="${rows[position].i}"]`)!.style.cssText=`${rows[position].height?`--row-height:${rows[position].height!*4/3}px;`:''}${pins.get(position)}`;});
    }
    const gridTable=grid.querySelector<HTMLElement>('.grid')!,insertHeight=layout.offsets.at(-1)!+headerHeight+'px';
    if(gridTable.style.getPropertyValue('--grid-insert-height')!==insertHeight)gridTable.style.setProperty('--grid-insert-height',insertHeight);
    const anchorTop=layout.offsets[anchorIndex]+anchorOffset;
    if(grid.scrollTop!==anchorTop)grid.scrollTop=anchorTop;
    if(masterEnd){const end=Math.min(rows.length-1,rows.findIndex(row=>row.id===masterEnd.id)+2);masterLandingScroll=Math.max(0,layout.offsets[end+1]+headerHeight-grid.clientHeight);}
    bindRowControls();refreshSelection(false,!reuseRows);groupManager?.paint();paintMoving();paintHypotheticalOverrides();rememberView();
    if(draft!==undefined&&!busy){
      syncDraft(draft,false,draftLiteral);
      if(wasInline){const editor=root.querySelector<HTMLTextAreaElement>('.cell-inline-editor')??root.querySelector<HTMLTextAreaElement>('#formula')!;editor.focus({preventScroll:true});editor.setSelectionRange(caret![0],caret![1]);}
    }
    repositionIngredientHints();
  };
  drawRowWindow=(force,reuseRows)=>draw(undefined,force,reuseRows);draw(vertical);
  if(bottomRow!==undefined){
    const row=body.querySelector<HTMLElement>(`tr[data-row="${bottomRow}"]`);
    if(row)grid.scrollTop+=row.getBoundingClientRect().bottom-grid.getBoundingClientRect().top-grid.clientTop-grid.clientHeight;
  }
  if(masterEnd){
    const end=Math.min(rows.length-1,rows.findIndex(row=>row.id===masterEnd.id)+2);
    masterLandingScroll=Math.max(0,layout.offsets[end+1]+headerHeight-grid.clientHeight);
  }
  grid.scrollLeft=scroll;
  let handleScope:string|undefined,handleRows:Set<string>|undefined,handleColumns:Set<string>|undefined;
  let handleRowIndices=navigationRows,handleColumnIndices=navigationColumns,handleRowSet=new Set(navigationRows),handleColumnSet=new Set(navigationColumns);
  selectionHandles=mountSelectionHandles(grid,{
    state:()=>{
      if(handleScope!==selectionScope){
        handleScope=selectionScope;const owner=scopedSelectionTable();
        handleRows=owner?new Set([owner.header,...owner.rows]):undefined;handleColumns=owner?new Set(owner.columns.map(field=>field.column)):undefined;
        handleRowIndices=navigationRows.filter(i=>!handleRows||handleRows.has(s.rows[i].id));handleColumnIndices=navigationColumns.filter(i=>!handleColumns||handleColumns.has(s.columns[i].id));
        handleRowSet=new Set(handleRowIndices);handleColumnSet=new Set(handleColumnIndices);
      }
      return{kind:selectionKind,bounds:bounds(),identity:`${s.id}:${generation}:${selected.r}:${selected.c}`,enabled:!busy&&draft===undefined&&!extraSelections.length&&!movingRows&&!movingColumns};
    },
    position:cell=>{
      const r=Number(cell.dataset.r),c=Number(cell.dataset.c);
      if(!inGrid(r,c))return;
      const position=selectionPaintPosition(r,c,Number(cell.dataset.displayR??r),Number(cell.dataset.displayC??c));
      if(handleRows&&!handleRows.has(s.rows[position.r]?.id)||handleColumns&&!handleColumns.has(s.columns[position.c]?.id))return;
      return position;
    },
    extend:(fixed,moving,kind)=>{
      const nearest=(index:number,axis:'row'|'column')=>{
        const visible=axis==='row'?handleRowIndices:handleColumnIndices,set=axis==='row'?handleRowSet:handleColumnSet;
        if(set.has(index))return index;
        return visible.reduce((best,i)=>Math.abs(i-index)<Math.abs(best-index)?i:best,visible[0]??index);
      };
      moving={r:nearest(moving.r,'row'),c:nearest(moving.c,'column')};
      const b=bounds();
      anchor={r:kind==='columns'?b.r1:fixed.r,c:kind==='rows'?b.c1:fixed.c};
      selected={r:kind==='columns'?b.r2:moving.r,c:kind==='rows'?b.c2:moving.c};selectionKind=kind;
      refreshSelection(true,true,false);
    },
    menu:openSelectionMenu,
  });
  selectionHandles.refresh();
  bind();
  groupManager?.refresh();
  root.querySelector<HTMLElement>('.tabs')!.scrollLeft=tabScroll;
  if(draft!==undefined)syncDraft(draft,false,draftLiteral);
  if(restoreTouchFocus&&draft!==undefined)root.querySelector<HTMLTextAreaElement>('#formula')?.focus({preventScroll:true});
  expandedEditor?.position();
  renderStatus();
  const toolbar=root.querySelector<HTMLElement>('.toolbar')!;
  closeToolbar=mountToolbar(toolbar,{order:book.toolbarOrder,dividers:book.toolbarDividers,editing:arrangingToolbar,selection:toolbarSelection,change:(order,dividers)=>commitDraft()&&mutateMetadata('Arrange toolbar',()=>{book.toolbarOrder=order;book.toolbarDividers=dividers;},[['toolbarOrder'],['toolbarDividers']])});
  toolbar.scrollLeft=toolbarScroll;
  groupControls?.positionMenu();
  rememberView();
  if(mealFocus&&mealVisible){
    mealPanel?.restoreFocus();
    const input=document.activeElement;
    if(mealSelection&&(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)&&input.selectionStart!==null)
      input.setSelectionRange(mealSelection.start,mealSelection.end,mealSelection.direction??undefined);
  }
}
function safeLink(value: string): boolean {
  return safeHyperlink(value);
}
function navigateIngredientRelationship(sheetIdTarget:string,row:string,column:string|undefined):boolean{
  if(!commitDraft())return false;
  const target=allSheets(book).find(sheet=>sheet.id===sheetIdTarget);
  const r=target?.rows.findIndex(item=>item.id===row)??-1,c=target?.columns.findIndex(item=>item.id===column)??-1;
  if(!target||r<0||c<0){flash('The linked source row or column is unavailable. Restore it before navigating.');return false;}
  rememberView();sheetId=target.id;referenceId=undefined;selectionScope=undefined;
  selected={r,c};anchor={...selected};selectionKind='cells';extraSelections=[];
  tableSelectionMode=false;tableSelectionTarget=undefined;
  page=Math.floor(r/60);scrollTarget={row:r,contextRows:0,align:'nearest'};
  render();root.querySelector<HTMLElement>('#grid-scroll')?.focus({preventScroll:true});return true;
}
const repositionIngredientHints=mountIngredientLinkHints(
  row=>commitDraft()&&mutate('Unlink ingredient amount',()=>unlinkIngredientAmount(book,row)),
  meal=>{
    const state=book.ingredientRelationships,table=state&&allTables(book).find(table=>table.id===state.meals);
    if(!table){flash('The linked Meals table is unavailable.');return false;}
    return navigateIngredientRelationship(table.sheet,meal,table.columns.find(column=>column.name.toLowerCase()==='meal')?.column);
  },
  row=>commitDraft()&&mutate('Unlink meal ingredient',()=>unlinkMealIngredient(book,row)),
);
mountHyperlinkHints(target=>{
  const logged=target.closest<HTMLElement>('[data-log-row][data-log-field]');
  if(logged&&mealPanel?.element.contains(logged)){
    const s=book.sheets.find(sheet=>sheet.id===mealSheet),field=logged.dataset.logField!;
    if(s){
      const column=field==='dayWeight'?masterLogging(book,s).label:
        mealLogContext(book,s,engine).fields.get(field==='dayExercise'?'notes':field as MealField);
      const url=column?getCell(s,logged.dataset.logRow!,column.column).link:undefined;
      if(url)return{anchor:logged,text:logged instanceof HTMLInputElement||logged instanceof HTMLTextAreaElement?logged.value:logged.textContent??'',url};
    }
  }
  const td=target.closest<HTMLElement>('td[data-r][data-c]'),formula=target.closest<HTMLElement>('#formula');
  if(!td&&!formula)return;
  const s=sheet(),row=td?Number(td.dataset.r):selected.r,column=td?Number(td.dataset.c):selected.c;
  if(!s.rows[row]||!s.columns[column])return;
  const cell=getCell(s,s.rows[row].id,s.columns[column].id),editor=target.closest('input,textarea');
  const text=editor instanceof HTMLInputElement||editor instanceof HTMLTextAreaElement?editor.value:cellText(cell,s,row,column),url=cell.link??text;
  const anchor=td?root.querySelector<HTMLElement>(`td[data-r="${row}"][data-c="${column}"]`)??td:formula;
  if(anchor&&safeLink(url))return{anchor,text,url};
});
function cellValidation(s:Sheet,row:string,column:string,owner:Workbook=book){
  if(allTables(owner).some(t=>t.sheet===s.id&&t.header===row&&t.columns.some(c=>c.column===column)))return;
  let assigned=s.validations.find(v=>v.rows.includes(row)&&v.columns.includes(column));
  if(!assigned&&owner.pickerSources[`${s.id}:${column}`]!=='manual'){
    const previous=adjacentTableForCell(owner,s,row,column)?.rows.at(-1);
    if(previous)assigned=s.validations.find(v=>v.rows.includes(previous)&&v.columns.includes(column));
  }
  if(!assigned)return;
  const units=owner.references?.filter(r=>r.kind==='units')??[];
  if(!units.some(u=>u.table&&assigned.source.includes(u.table)||u.nameId&&assigned.source.includes(u.nameId)))return assigned;
  const strip=(ast:Ast):Ast|undefined=>{if(validationReference(owner,ast,s.id)?.kind==='units')return;if(ast.kind==='call'&&ast.name==='VSTACK'){const args=ast.args.map(strip).filter((arg):arg is Ast=>!!arg);return args.length>1?{...ast,args}:args[0];}return ast;};
  const ast=strip(assigned.source.startsWith('{')?JSON.parse(assigned.source) as Ast:compile(assigned.source,owner,s.id,row,column));return ast?{...assigned,source:JSON.stringify(ast)}:undefined;
}
function touchTargetSelected():boolean{
  return!!touchCell&&touchCell.sheet===sheetId&&touchCell.row===sheet().rows[selected.r]?.id&&touchCell.column===sheet().columns[selected.c]?.id&&selectionKind==='cells'&&!extraSelections.length&&anchor.r===selected.r&&anchor.c===selected.c;
}
function hideTouchEditor():void{
  if(!touchCell)return;
  touchCell=undefined;touchOutsideGesture=false;
  const form=root.querySelector<HTMLElement>('#formula-form');
  form?.classList.remove('touch-editing');
  form?.querySelector('#touch-edit-done')?.remove();
  for(const property of ['left','width','top'])form?.style.removeProperty(property);
  const toggle=form?.querySelector<HTMLButtonElement>('.touch-dropdown-toggle');if(toggle)toggle.hidden=true;
  form?.querySelectorAll<HTMLButtonElement>('[data-touch-navigation]').forEach(button=>button.hidden=true);
  const input=form?.querySelector<HTMLTextAreaElement>('#formula');
  for(const attribute of ['role','aria-expanded','aria-controls'])input?.removeAttribute(attribute);
  root.style.removeProperty('height');root.style.removeProperty('padding-bottom');
  root.querySelector<HTMLElement>('#grid-scroll')?.style.removeProperty('padding-bottom');
}
function touchViewport(){
  const viewport=window.visualViewport,top=viewport?.offsetTop??0,left=viewport?.offsetLeft??0,width=viewport?.width??innerWidth;
  let bottom=Math.min(top+(viewport?.height??innerHeight),document.documentElement.clientHeight||innerHeight);
  const keyboard=touchKeyboard?.boundingRect;
  if(keyboard&&keyboard.height>0&&keyboard.width>0&&keyboard.left<left+width&&keyboard.right>left)bottom=Math.min(bottom,keyboard.top);
  return{top,left,width,bottom:Math.max(top,bottom),height:Math.max(0,bottom-top)};
}
function positionTouchEditor(reveal=false):void{
  if(!touchTargetSelected())return;
  const form=root.querySelector<HTMLElement>('#formula-form')!,{top,left,bottom:visibleBottom,width}=touchViewport();
  const alert=root.querySelector<HTMLElement>('#error'),alertBounds=alert&&!alert.hidden?alert.getBoundingClientRect():undefined;
  const viewportBottom=alertBounds&&alertBounds.left<left+width&&alertBounds.right>left&&alertBounds.bottom>top&&alertBounds.top<visibleBottom
    ?Math.max(top,alertBounds.top):visibleBottom;
  const editorHeight=form.getBoundingClientRect().height;
  root.style.height=viewportBottom+'px';root.style.paddingBottom=editorHeight+'px';
  form.style.left=left+'px';form.style.width=width+'px';form.style.top=Math.max(top,viewportBottom-editorHeight)+'px';
  const grid=root.querySelector<HTMLElement>('#grid-scroll')!,bottom=form.getBoundingClientRect().top;
  grid.style.paddingBottom=Math.max(0,grid.getBoundingClientRect().bottom-bottom+8)+'px';
  if(reveal){
    const cell=root.querySelector<HTMLElement>(`td[data-r="${selected.r}"][data-c="${selected.c}"]`),rect=cell?.getBoundingClientRect(),gridTop=Math.max(top,grid.getBoundingClientRect().top);
    if(rect&&bottom>gridTop){
      if(rect.bottom>bottom-8)grid.scrollTop+=rect.bottom-bottom+8;
      else if(rect.top<gridTop+28)grid.scrollTop-=gridTop+28-rect.top;
    }
  }
}
function beginTouchEdit(focus=true):boolean{
  if(!touchInputDevice||busy||expandedEditor||!editableReference()||gridReference()?.error||!inGrid(selected.r,selected.c)||extraSelections.length||selectionKind!=='cells'||anchor.r!==selected.r||anchor.c!==selected.c)return false;
  const input=root.querySelector<HTMLTextAreaElement>('#formula')!,s=sheet(),form=root.querySelector<HTMLElement>('#formula-form')!;
  const starting=!touchCell,targetChanged=touchCell?.sheet!==s.id||touchCell.row!==s.rows[selected.r].id||touchCell.column!==s.columns[selected.c].id;
  touchCell={sheet:sheetId,row:s.rows[selected.r].id,column:s.columns[selected.c].id};
  form.classList.add('touch-editing');
  form.querySelectorAll<HTMLButtonElement>('[data-touch-navigation]').forEach(button=>{
    button.hidden=false;
    button.disabled=busy||(button.dataset.touchNavigation==='right'?selected.c>=navigationColumns.at(-1)!:button.dataset.touchNavigation==='left'?selected.c<=navigationColumns[0]:selected.r>=navigationRows.at(-1)!);
  });
  if(!form.querySelector('#touch-edit-done')){
    const done=document.createElement('button');done.id='touch-edit-done';done.type='submit';done.className='icon-button';
    done.setAttribute('aria-label','Finish cell edit');done.title='Finish cell edit and close keyboard';done.innerHTML=toolbarIcon('check');
    done.onpointerdown=e=>e.preventDefault();input.after(done);
  }
  input.enterKeyHint=exerciseSelected()?'enter':'done';
  if(targetChanged||focus)input.inputMode=quantityKeyboardCell(book,s.id,touchCell.row,touchCell.column)?'decimal':'text';
  const toggle=form.querySelector<HTMLButtonElement>('.touch-dropdown-toggle')!;
  toggle.hidden=!cellValidation(s,touchCell.row,touchCell.column);
  if(toggle.hidden){input.removeAttribute('role');input.removeAttribute('aria-expanded');input.removeAttribute('aria-controls');}
  else{input.setAttribute('role','combobox');input.setAttribute('aria-expanded',String(!!closeCellDropdown));input.setAttribute('aria-controls','touch-cell-options');}
  resizeExerciseEditor(input);
  positionTouchEditor(focus||starting);
  if(focus){input.focus({preventScroll:true});input.select();}
  return true;
}
function openTouchCell(cell:HTMLElement):void{
  if(beginTouchEdit())openCellDropdown(cell,false);
}
function touchViewportChanged():void{
  if(!touchCell){
    root.querySelectorAll<HTMLTextAreaElement>('.multiline-cell-editor').forEach(resizeExerciseEditor);
    return;
  }
  const input=root.querySelector<HTMLTextAreaElement>('#formula');if(input)resizeExerciseEditor(input);
  positionTouchEditor(true);
}
window.visualViewport?.addEventListener('resize',touchViewportChanged);
window.visualViewport?.addEventListener('scroll',()=>positionTouchEditor());
window.addEventListener('resize',touchViewportChanged);
touchKeyboard?.addEventListener('geometrychange',touchViewportChanged);
document.addEventListener('pointerdown',e=>{
  if(!touchCell||(e.target as HTMLElement).closest('#formula-form,.cell-dropdown,td[data-r],#error .error-dismiss'))return;
  touchOutsideGesture=true;
  if((e.target as HTMLElement).closest('button,a'))e.preventDefault();
},{capture:true});
document.addEventListener('click',e=>{
  // Opening the bottom editor can move the same tap's click onto an outside control.
  if(touchClickPointer!==undefined&&e.detail>0&&(!(e instanceof PointerEvent)||e.pointerId===touchClickPointer)){
    touchClickPointer=undefined;e.preventDefault();e.stopImmediatePropagation();return;
  }
  touchOutsideGesture=false;
  if(!touchCell||(e.target as HTMLElement).closest('#formula-form,.cell-dropdown,td[data-r],#error .error-dismiss'))return;
  const control=(e.target as HTMLElement).closest<HTMLElement>('input,textarea,select');
  const selector=control?.id?`#${CSS.escape(control.id)}`:control?.dataset.appendColumn?`[data-append-column="${CSS.escape(control.dataset.appendColumn)}"]`:undefined;
  if(!commitDraft()){e.preventDefault();e.stopImmediatePropagation();return;}
  closeCellDropdown?.();hideTouchEditor();
  if(control)(control.isConnected?control:selector?root.querySelector<HTMLElement>(selector):undefined)?.focus({preventScroll:true});
},{capture:true});
document.addEventListener('pointermove',e=>{
  if(touchTap?.pointer===e.pointerId&&Math.hypot(e.clientX-touchTap.x,e.clientY-touchTap.y)>8)touchTap=undefined;
},{passive:true});
document.addEventListener('pointercancel',()=>{touchTap=undefined;touchOutsideGesture=false;touchClickPointer=undefined;});
document.addEventListener('pointerup',e=>{
  const tap=touchTap;touchTap=undefined;
  if(!tap||tap.pointer!==e.pointerId||tap.r!==selected.r||tap.c!==selected.c)return;
  const cell=(e.target as HTMLElement).closest<HTMLElement>('td[data-r]');
  if(!cell||Number(cell.dataset.r)!==tap.r||Number(cell.dataset.c)!==tap.c)return;
  touchTapHandled=e.timeStamp;
  touchClickPointer=e.pointerId;
  if(tap.menu)openSelectionMenu(e.clientX,e.clientY);
  else if(beginTouchEdit())openCellDropdown(cell,false);
},{capture:true});
function refreshDropdownControl():void{
  root.querySelectorAll('#grid-scroll [data-cell-dropdown]').forEach(el=>el.remove());
  const s=sheet(),b=bounds(),cell=root.querySelector<HTMLElement>(`td[data-r="${selected.r}"][data-c="${selected.c}"]`);
  if(!cell||b.r1!==b.r2||b.c1!==b.c2||!editableReference()||!inGrid(selected.r,selected.c)||!cellValidation(s,s.rows[selected.r].id,s.columns[selected.c].id)||cell.querySelector('textarea'))return;
  const button=createCellDropdownTrigger();
  button.onpointerdown=e=>{e.preventDefault();e.stopPropagation();};
  button.onclick=e=>{e.stopPropagation();if(!touchInputDevice||beginTouchEdit())openCellDropdown(cell);};cell.append(button);
}
function dropdownContext(){return{book,engine,mutate};}
function openCellDropdown(cell?:HTMLElement,force=true,query?:string,external?:{sheet?:Sheet;row:string;column:string;placement?:'above';manual:()=>void;linked?:()=>void;select?:(choice:DropdownChoice)=>boolean;chosen:()=>void;restoreFocus?:()=>void},context:ReturnType<typeof dropdownContext>&{transient?:true}=dropdownContext()):void{
  const {book,engine,mutate}=context;
  closeCellDropdown?.();
  if(busy||!editableReference()||!external&&!inGrid(selected.r,selected.c))return;
  const s=external?.sheet??sheet(),row=external?.row??s.rows[selected.r].id,column=external?.column??s.columns[selected.c].id,validation=cellValidation(s,row,column,book);
  cell??=root.querySelector<HTMLElement>(`td[data-r="${selected.r}"][data-c="${selected.c}"]`)??undefined;
  if(!validation||!cell){if(external)flash('No dropdown is assigned to this field. Assign its DD in the spreadsheet; typed input is still available.');return;}
  if(!external&&touchInputDevice&&!touchCell&&!beginTouchEdit())return;
  const sharedInput=!external&&touchCell?root.querySelector<HTMLTextAreaElement>('#formula')!:undefined;
  if(!sharedInput&&!commitDraft())return;
  const preferenceKey=`default:${s.id}:${column}`,listKey=`list:${s.id}:${column}`,previous=getCell(s,row,column);
  if(!force&&book.pickerSources[preferenceKey]==='manual'&&!previous.binding&&!previous.recipeSelection&&!previous.formula&&(previous.value===undefined||previous.value===null||previous.value==='')){
    syncDraft('',true,true);return;
  }
  const popup=document.createElement('div'),controller=new AbortController();
  popup.className='cell-dropdown';popup.setAttribute('aria-label','Cell dropdown');
  if(external)popup.dataset.mealLogPicker='true';
  let disposeOptions:(()=>void)|undefined,optionSearch:HTMLInputElement|HTMLTextAreaElement|undefined;
  const toggle=root.querySelector<HTMLButtonElement>('.touch-dropdown-toggle');
  const close=()=>{
    controller.abort();disposeOptions?.();popup.remove();
    if(closeCellDropdown===close){closeCellDropdown=undefined;refreshCellDropdown=undefined;}
    if(sharedInput){sharedInput.setAttribute('aria-expanded','false');toggle?.setAttribute('aria-expanded','false');toggle?.setAttribute('aria-label','Show cell choices');}
  };closeCellDropdown=close;
  const restoreFocus=()=>{
    const target=external?(cell?.matches('button,input,textarea')?cell:cell?.querySelector<HTMLElement>('input,button')):root.querySelector<HTMLElement>('#grid-scroll');
    if(external?.restoreFocus)external.restoreFocus();else target?.focus({preventScroll:true});
  };
  if(sharedInput){sharedInput.setAttribute('aria-expanded','true');toggle?.setAttribute('aria-expanded','true');toggle?.setAttribute('aria-label','Hide cell choices');}
  try{
    engine.beginPass();const resolved=validationChoiceGroups(book,validation,row,column,engine),groups=resolved.filter((group,i)=>resolved.findIndex(g=>g.id===group.id)===i);
    if(!groups.length)throw Error('No dropdown sources are configured.');
    const remembered=book.pickerSources[preferenceKey]??book.pickerSources[`${s.id}:${column}`];
    const selectedBinding=previous.recipeSelection?.main.binding??previous.binding;
    const linked=groups.filter(group=>group.choices.some(choice=>choice.binding?.table===selectedBinding?.table&&choice.binding?.row===selectedBinding?.row&&choice.binding?.column===selectedBinding?.column&&selectedBinding));
    let active=selectedBinding?(linked.find(g=>g.id===remembered)??linked[0]??groups.find(g=>g.target?.table===selectedBinding.table&&g.target?.column===selectedBinding.column))?.id:previous.value!==undefined&&previous.value!==null&&previous.value!==''&&!previous.formula?'manual':undefined;
    active??=remembered==='manual'||groups.some(g=>g.id===remembered)?remembered:groups[0].id;
    let browsing=active!=='manual'?active:groups.some(g=>g.id===book.pickerSources[listKey])?book.pickerSources[listKey]:groups[0].id;
    const remember=(source:string)=>{
      if(book.pickerSources[preferenceKey]===source&&book.pickerSources[listKey]===browsing)return;
      book.pickerSources[preferenceKey]=source;book.pickerSources[listKey]=browsing;if(!context.transient){changed('Remember dropdown source',false,false,capturePatch(book,[['pickerSources']]));renderStatus();}
    };
    popup.innerHTML=`<div class="dropdown-source-tabs"><div role="tablist" aria-label="Dropdown sources"></div>${dropdownManualActionHtml}<button type="button" class="dropdown-add-source" aria-label="Choose another source" title="Choose another source…">+</button></div><div class="dropdown-panel" role="tabpanel"></div>`;
    const tabs=popup.querySelector<HTMLElement>('[role="tablist"]')!,panel=popup.querySelector<HTMLElement>('[role="tabpanel"]')!;
    const manual=popup.querySelector<HTMLButtonElement>('.dropdown-manual-action')!,options=groups.map(g=>({id:g.id,name:g.name==='Dropdown'?'Options':g.name}));
    const position=()=>{
      if(!popup.isConnected)return;
      if(external){
        if(positionTouchPanelDropdown(popup,cell!,450,()=>{close();restoreFocus();}))return;
        const rect=cell!.getBoundingClientRect(),viewport=visualViewport,viewportTop=viewport?.offsetTop??0,height=viewport?.height??innerHeight;
        const surface=cell!.closest('.meal-log-panel'),scroller=cell!.closest('.meal-log-scroll,.capture-foods');
        const top=Math.max(viewportTop,scroller?.getBoundingClientRect().top??viewportTop);
        const keyboard=touchKeyboard?.boundingRect,footer=[...surface?.querySelectorAll<HTMLElement>('.meal-log-footer,.capture-footer')??[]].find(footer=>footer.checkVisibility());
        const bottom=Math.min(viewportTop+height,keyboard&&keyboard.height>0?keyboard.top:Infinity,footer?.getBoundingClientRect().top??Infinity);
        popup.style.width=Math.min(450,innerWidth-20)+'px';popup.style.maxHeight=Math.max(0,Math.min(360,bottom-top-20))+'px';
        const above=Math.max(0,Math.min(rect.top-4,bottom-10)-top-10),below=Math.max(0,bottom-10-Math.max(rect.bottom+4,top+10));
        const under=external.placement!=='above'&&(popup.offsetHeight<=below||below>=above);
        popup.style.maxHeight=Math.min(360,under?below:above)+'px';
        popup.style.left=Math.max(10,Math.min(rect.left,innerWidth-popup.offsetWidth-10))+'px';popup.style.top=Math.max(top+10,Math.min(under?rect.bottom+4:rect.top-popup.offsetHeight-4,bottom-popup.offsetHeight-10))+'px';return;
      }
      if(sharedInput){
        if(!touchTargetSelected()){close();return;}
        const viewport=window.visualViewport,left=viewport?.offsetLeft??0,top=viewport?.offsetTop??0,width=viewport?.width??innerWidth;
        const bar=root.querySelector<HTMLElement>('#formula-form')!.getBoundingClientRect();
        popup.style.width=Math.max(0,width-12)+'px';popup.style.maxHeight=Math.max(0,Math.min(360,bar.top-top-12))+'px';
        popup.style.left=left+6+'px';popup.style.top=Math.max(top+6,bar.top-popup.getBoundingClientRect().height-4)+'px';return;
      }
      cell=root.querySelector<HTMLElement>(`td[data-r="${selected.r}"][data-c="${selected.c}"]`)??undefined;
      const grid=root.querySelector<HTMLElement>('#grid-scroll')!.getBoundingClientRect(),anchor=cell?.getBoundingClientRect();
      if(!anchor||anchor.bottom<=grid.top||anchor.top>=grid.bottom||anchor.right<=grid.left||anchor.left>=grid.right){close();return;}
      const rect=cell!.getBoundingClientRect(),available=Math.max(rect.top,innerHeight-rect.bottom)-12;
      popup.style.width=Math.min(Math.max(320,rect.width),innerWidth-12)+'px';popup.style.maxHeight=Math.max(120,Math.min(360,available))+'px';
      const bounds=popup.getBoundingClientRect();popup.style.left=Math.max(6,Math.min(rect.left,innerWidth-bounds.width-6))+'px';popup.style.top=(innerHeight-rect.bottom>=bounds.height+6?rect.bottom+3:Math.max(6,rect.top-bounds.height-3))+'px';
    };
    const choose=(choice:DropdownChoice)=>{
      const previousDraft=draft,previousLiteral=draftLiteral;
      if(sharedInput){draft=undefined;draftLiteral=false;hideTouchEditor();}
      remember(browsing);
      close();
      if(external?.select){
        try{
          if(!allSheets(book).includes(s)||!s.rows.some(r=>r.id===row)||!s.columns.some(c=>c.id===column)||cellValidation(s,row,column)?.id!==validation.id)throw Error('The dropdown target changed. Open it again.');
          if(external.select(choice))external.chosen();
        }catch(error){flash(error);}
        return;
      }
      const ok=mutate('Choose dropdown option',()=>{
        if(!s.rows.some(r=>r.id===row)||!s.columns.some(c=>c.id===column)||cellValidation(s,row,column,book)?.id!==validation.id)throw Error('The dropdown target changed. Open it again.');
        if(choice.binding){
          writeGridBinding(book,s,row,column,choice.binding);external?.linked?.();
          const config=s.mealLog??(isMasterSheet(book,s)?mealLogConfig(book,s):undefined),table=config&&allTables(book).find(table=>table.id===config.table);
          if(config&&table?.columns.some(field=>field.id===config.fields.food&&field.column===column)){
            refreshMealIngredientCalculations(book,s,row);
            const choices=groups.find(group=>group.choices.some(item=>item.binding?.table===choice.binding?.table&&item.binding?.row===choice.binding?.row&&item.binding?.column===choice.binding?.column))?.choices;
            const source=choices&&recipePickerSource(book,choices,new Engine(book));
            if(source)applyMealRecipeCalculations(book,s,row,source);
          }
        }
        else writeGridCell(book,s,row,column,String(choice.raw??''),typeof choice.raw==='string');
        if(s.mealLog&&allTables(book).find(table=>table.id===s.mealLog!.table)?.columns.find(field=>field.id===s.mealLog!.fields.food)?.column===column)markMealNeedsNutrition(book,s,row);
      });
      if(ok&&!external)cellTextEdit=undefined;
      if(!ok&&sharedInput&&previousDraft!==undefined){syncDraft(previousDraft,true,previousLiteral);return;}
      if(ok&&external)external.chosen();else if(!external)root.querySelector<HTMLElement>('#grid-scroll')?.focus({preventScroll:true});
    };
    const draw=()=>{
      tabs.replaceChildren();
      for(const [i,option] of options.entries()){
        const button=document.createElement('button');button.type='button';button.id=`dropdown-source-tab-${i}`;button.setAttribute('role','tab');button.setAttribute('aria-selected',String(active===option.id));button.setAttribute('aria-controls','dropdown-source-panel');button.tabIndex=browsing===option.id?0:-1;button.textContent=option.name;
        button.onclick=()=>{
          active=browsing=option.id;remember(active);
          draw();const selectedTab=tabs.querySelector<HTMLButtonElement>('[aria-selected="true"]');(sharedInput??(external&&touchInputDevice?panel.querySelector<HTMLInputElement>('input'):selectedTab))?.focus({preventScroll:true});selectedTab?.scrollIntoView({block:'nearest',inline:'nearest'});
        };
        tabs.append(button);
      }
      manual.setAttribute('aria-pressed',String(active==='manual'));
      panel.id='dropdown-source-panel';panel.setAttribute('aria-labelledby',`dropdown-source-tab-${options.findIndex(o=>o.id===browsing)}`);
      {
        const group=groups.find(g=>g.id===browsing)!;
        const keyword=optionSearch?.value??(sharedInput?query??draft??'':query??'');
        disposeOptions?.();
        const source=external?.select?undefined:recipePickerSource(book,group.choices,engine);
        const quantityColumn=()=>{
          const saved=getCell(s,row,column).recipeSelection?.main.quantity;
          if(saved&&typeof saved!=='number'&&!saved.missing&&saved.sheet===s.id&&saved.row===row&&s.columns.some(field=>field.id===saved.column))return saved.column;
          const target=allTables(book).find(table=>table.sheet===s.id&&table.rows.includes(row)&&table.columns.some(field=>field.column===column));
          if(!target)return;
          const fields=s.mealLog?.table===target.id?s.mealLog.fields:mapMealFields(target);
          if(target.columns.find(field=>field.id===fields.food)?.column===column)return target.columns.find(field=>field.id===fields.amount)?.column;
        };
        let heldDraft:{value:string|undefined;literal:boolean}|undefined;
        const choices=source?group.choices.filter(choice=>!choice.binding||!source.hierarchy.rows.get(choice.binding.row)?.parent||choice.binding.row===selectedBinding?.row):group.choices;
        const mounted=mountDropdownOptions(panel,{choices,value:choice=>choice.value,name:group.name,choose,position,sharedInput,initialQuery:keyword,empty:'No available options. Edit the source DD.',
          selected:choice=>{const previous=getCell(s,row,column),binding=previous.recipeSelection?.main.binding??previous.binding;return!!choice.binding&&binding?.table===choice.binding.table&&binding?.row===choice.binding.row&&binding?.column===choice.binding.column;},
          group:source?{
            children:choice=>choice.binding&&source.hierarchy.rows.get(choice.binding.row)?.children,
            initial:choice=>{
              const saved=getCell(s,row,column).recipeSelection;
              if(saved&&saved.main.binding.table===choice.binding?.table&&saved.main.binding.row===choice.binding.row&&saved.main.binding.column===choice.binding.column){
                const items=restoreRecipePickerSelection(book,s,row,column,group.choices,engine)!;
                return{quantity:items[0].quantity,addons:items.slice(1)};
              }
              const amount=quantityColumn(),value=amount?scalar(engine.cell(s.id,row,amount)):null;
              return{quantity:value===null||value===''?1:isFault(value)?value.error:String(value),addons:[]};
            },
            start:()=>{if(sharedInput){heldDraft={value:draft,literal:draftLiteral};draft=undefined;draftLiteral=false;}},
            cancel:()=>{if(sharedInput&&heldDraft){draft=heldDraft.value;draftLiteral=heldDraft.literal;sharedInput.value=draft??inputText(current());heldDraft=undefined;}},
            close:()=>{close();if(sharedInput)sharedInput.focus({preventScroll:true});else restoreFocus();},
            error:flash,
            apply:(choice,quantity,addons)=>{
              const retainedDraft=heldDraft;heldDraft=undefined;
              if(sharedInput){draft=undefined;draftLiteral=false;hideTouchEditor();}
              const ok=mutate('Choose recipe and add-ons',()=>{
                if(!allSheets(book).includes(s)||!s.rows.some(item=>item.id===row)||!s.columns.some(item=>item.id===column)||cellValidation(s,row,column,book)?.id!==validation.id)throw Error('The dropdown target changed. Open it again.');
                const currentChoices=validationChoiceGroups(book,validation,row,column,engine).find(item=>item.id===group.id)?.choices;
                const binding=choice.binding;
                if(!currentChoices||!binding||[choice,...addons.map(item=>item.choice)].some(item=>!currentChoices.some(current=>current.binding?.table===item.binding?.table&&current.binding?.row===item.binding?.row&&current.binding?.column===item.binding?.column)))
                  throw Error('The recipe source changed. Reopen the picker before applying.');
                expandAdjacentTable(book,s,row,column);
                saveRecipePickerSelection(book,s,row,column,currentChoices,binding.row,quantity,addons.map(item=>({row:item.choice.binding!.row,quantity:item.quantity})),quantityColumn());
                external?.linked?.();
                const config=s.mealLog,table=config&&allTables(book).find(table=>table.id===config.table);
                if(config&&table?.columns.some(field=>field.id===config.fields.food&&field.column===column)){
                  refreshMealIngredientCalculations(book,s,row);
                  applyMealRecipeCalculations(book,s,row);
                  markMealNeedsNutrition(book,s,row);
                }
              });
              if(!ok&&sharedInput&&retainedDraft){draft=retainedDraft.value;draftLiteral=retainedDraft.literal;sharedInput.value=draft??inputText(current());}
              if(ok){remember(browsing);external?.chosen();}
              return ok;
            }
          }:undefined});
        disposeOptions=mounted.dispose;optionSearch=mounted.search;refreshCellDropdown=sharedInput?mounted.refresh:undefined;if(sharedInput)mounted.list.id='touch-cell-options';
        manual.onclick=()=>{
          if(!external&&sharedInput&&!draftLiteral){
            try{
              for(const binding of cellTextBindings.values())binding.flush();
              const edit=ensureCellTextEdit(),change=edit.groups.checkpoint(textInputState(sharedInput));
              recordCellTextModes(edit,[change],false,true);
            }catch(error){flash(error);return;}
          }
          remember('manual');close();if(external){external.manual();return;}
          syncDraft(sharedInput?(draft??inputText(current())):cellText(current(),s,selected.r,selected.c),true,true);
        };
      }
      position();
    };
    const addSource=popup.querySelector<HTMLButtonElement>('.dropdown-add-source')!;
    if(external?.sheet){addSource.disabled=true;addSource.title='Open this field in its source spreadsheet to change its dropdown assignment.';}
    addSource.onclick=()=>{if(!commitDraft())return;hideTouchEditor();close();openDropdownAssignment();};
    if(sharedInput)popup.onpointerdown=e=>{if((e.target as HTMLElement).closest('button'))e.preventDefault();};
    popup.onkeydown=e=>{
      if(e.key==='Escape'){
        e.preventDefault();e.stopPropagation();
        close();restoreFocus();
        return;
      }
      const focused=document.activeElement as HTMLElement|null;
      if(focused?.getAttribute('role')==='tab'&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
        e.preventDefault();const at=options.findIndex(o=>o.id===browsing),next=e.key==='Home'?0:e.key==='End'?options.length-1:(at+(e.key==='ArrowRight'?1:-1)+options.length)%options.length;
        tabs.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next].click();
      }else{
        const search=sharedInput??panel.querySelector<HTMLInputElement>('input')!,list=panel.querySelector<HTMLElement>('[role="listbox"]')!;
        dropdownOptionsKey(e,search,list);
      }
      e.stopPropagation();
    };
    (cell?.closest('dialog[open]')??document.body).append(popup);draw();position();
    document.addEventListener('pointerdown',e=>{
      const addingFood=external&&e.target instanceof Element&&e.target.closest('.meal-log-panel [data-log-add],.meal-log-panel [data-log-insert]');
      if(!addingFood&&!popup.contains(e.target as Node)&&!cell!.contains(e.target as Node)&&!(sharedInput&&(e.target as HTMLElement).closest('#formula-form')))close();
    },{capture:true,signal:controller.signal});
    document.addEventListener('scroll',e=>{if(!popup.contains(e.target as Node))position();},{capture:true,signal:controller.signal});
    window.addEventListener('resize',position,{signal:controller.signal});
    window.visualViewport?.addEventListener('resize',position,{signal:controller.signal});
    window.visualViewport?.addEventListener('scroll',position,{signal:controller.signal});
    touchKeyboard?.addEventListener('geometrychange',position,{signal:controller.signal});
    if(sharedInput){if(query!==undefined){sharedInput.value=query;sharedInput.dispatchEvent(new Event('input',{bubbles:true}));}sharedInput.focus({preventScroll:true});}
    else if(query!==undefined){
      const search=panel.querySelector<HTMLInputElement>('input')!;search.value=query;search.dispatchEvent(new Event('input',{bubbles:true}));search.focus({preventScroll:true});
    }else if(external||matchMedia('(pointer:fine)').matches)panel.querySelector<HTMLElement>('input,textarea')?.focus({preventScroll:true});
  }catch(e){close();flash(`Dropdown could not open: ${e instanceof Error?e.message:String(e)}`);}
}
function openCellDatePicker(cell:HTMLElement):boolean{
  const s=sheet(),row=s.rows[Number(cell.dataset.r)].id,column=s.columns[Number(cell.dataset.c)].id,previous=getCell(s,row,column);
  if(!isDateFormat(previous.format?.number)||allTables(book).some(t=>t.sheet===s.id&&t.header===row&&t.columns.some(c=>c.column===column)))return false;
  const context=dateFormatContext(engine,book,s.id,row,previous);
  if(!context.enabled)return false;
  if(busy||!editableReference()||!commitDraft())return true;
  closeCellDropdown?.();
  const value=scalar(engine.cell(s.id,row,column)),iso=typeof value==='number'?excelDateText(value):typeof value==='string'?parseDateInput(value,context.year,true):undefined;
  const initial=typeof iso==='string'?iso:typeof iso==='number'?excelDateText(iso):'';
  const popup=document.createElement('div'),controller=new AbortController();
  popup.className='cell-dropdown cell-date-picker';popup.setAttribute('role','group');popup.setAttribute('aria-label','Date picker');
  popup.innerHTML=`<div class="dropdown-panel"><form id="cell-date-form"><div class="button-row"><input id="cell-date" aria-label="Date" type="date" min="1900-01-01" max="9999-12-31" value="${esc(initial??'')}" required><button id="clear-cell-date" type="button" aria-label="Clear date">Clear</button><button id="close-cell-date" class="icon-button" type="button" aria-label="Close date picker">${toolbarIcon('close')}</button></div><p id="cell-date-error" role="alert" hidden></p></form></div>`;
  const input=popup.querySelector<HTMLInputElement>('#cell-date')!,message=popup.querySelector<HTMLElement>('#cell-date-error')!;
  const close=()=>{controller.abort();popup.remove();if(closeCellDropdown===close)closeCellDropdown=undefined;};
  closeCellDropdown=close;
  const position=()=>{
    const r=s.rows.findIndex(r=>r.id===row),c=s.columns.findIndex(c=>c.id===column),anchor=root.querySelector<HTMLElement>(`td[data-r="${r}"][data-c="${c}"]`);
    if(!anchor){close();return;}
    const rect=anchor.getBoundingClientRect(),viewport=visualViewport,left=viewport?.offsetLeft??0,top=viewport?.offsetTop??0,width=viewport?.width??innerWidth,height=viewport?.height??innerHeight;
    popup.style.width=Math.min(336,width-12)+'px';const box=popup.getBoundingClientRect();
    popup.style.left=Math.max(left+6,Math.min(rect.left,left+width-box.width-6))+'px';
    popup.style.top=Math.max(top+6,Math.min(rect.bottom+4,top+height-box.height-6))+'px';
  };
    const apply=(clear=false)=>{
      if(!clear&&(!input.value||!input.reportValidity()))return;
      const serial=clear?undefined:parseDateInput(input.value);
      if(!clear&&serial===undefined){message.hidden=false;message.textContent='Choose a valid date.';position();return;}
      if(mutate(clear?'Clear date':'Choose date',()=>{
        if(!s.rows.some(r=>r.id===row)||!s.columns.some(c=>c.id===column)||!dateFormatContext(engine,book,s.id,row,getCell(s,row,column)).enabled)throw Error('The date target changed. Open it again.');
        writeCellInput(s,row,column,clear?'':String(serial));
      }))close();
    };
    popup.querySelector<HTMLFormElement>('form')!.onsubmit=e=>{e.preventDefault();apply();};
    input.onchange=()=>{if(input.value)apply();};
    popup.querySelector<HTMLButtonElement>('#clear-cell-date')!.onclick=()=>apply(true);
    popup.querySelector<HTMLButtonElement>('#close-cell-date')!.onclick=close;
    popup.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close();cell.focus({preventScroll:true});}e.stopPropagation();};
    popup.addEventListener('focusout',e=>{if(e.relatedTarget instanceof Node&&!popup.contains(e.relatedTarget)&&!cell.contains(e.relatedTarget))close();});
    document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target as Node)&&!cell.contains(e.target as Node))close();},{capture:true,signal:controller.signal});
    document.addEventListener('scroll',position,{capture:true,signal:controller.signal});
    window.addEventListener('resize',position,{signal:controller.signal});visualViewport?.addEventListener('resize',position,{signal:controller.signal});
    document.body.append(popup);position();
    input.focus({preventScroll:true});
    if(input.showPicker)try{input.showPicker();}catch(error){message.hidden=false;message.textContent=`Calendar could not open automatically. Use the date field. ${error instanceof Error?error.message:String(error)}`;position();}
  return true;
}
function bindRowControls():void {
  const grid=root.querySelector<HTMLElement>('#grid-scroll')!;
  grid.querySelectorAll<HTMLElement>('td[data-r]').forEach(el=>{
    el.onpointerdown=e=>{
      if((e.target as HTMLElement).closest('textarea,input,button'))return;
      if(!inGrid(Number(el.dataset.r),Number(el.dataset.c)))return;
      if(touchInputDevice)e.preventDefault();
      if(touchInputDevice&&!touchSelection&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){
        const r=Number(el.dataset.r),c=Number(el.dataset.c);
        touchTap={pointer:e.pointerId,x:e.clientX,y:e.clientY,r,c,menu:touchTargetSelected()&&r===selected.r&&c===selected.c};
        if(touchTap.menu)return;
      }
      closeCellDropdown?.();
      if(!commitDraft()){touchTap=undefined;return;}
      beginSelection(e,'cells');
      selected={r:Number(el.dataset.r),c:Number(el.dataset.c)};if(!e.shiftKey||selectionKind!=='cells')anchor={...selected};selectionKind='cells';
      if(touchSelection){e.preventDefault();touchPointer=e.pointerId;(root.querySelector('#grid-scroll') as HTMLElement).setPointerCapture(e.pointerId);}
      refreshSelection();(root.querySelector('#grid-scroll') as HTMLElement).focus({preventScroll:true});
    };
    el.onclick=e=>{if(touchInputDevice&&e.timeStamp-touchTapHandled<100)return;if(!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!extraSelections.length&&e.detail<2&&!(e.target as HTMLElement).closest('textarea,input,button')&&anchor.r===selected.r&&anchor.c===selected.c){if(touchInputDevice)openTouchCell(el);else if(!openCellDatePicker(el))openCellDropdown(el,false);}};
    el.ondblclick=()=>{if(touchInputDevice)return;closeCellDropdown?.();openEditor();};
  });
  const fill=grid.querySelector<HTMLButtonElement>('[data-fill-handle]');if(fill)fill.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation();if(!commitDraft())return;if(calendarPlan){flash('Use One page for drag fill across rows.');return;}const range=requireRectangle('Fill');if(!range)return;extraSelections=[];anchor={r:range.r1,c:range.c1};selected={r:range.r2,c:range.c2};fillSource={...range};fillPointer=e.pointerId;(root.querySelector('#grid-scroll') as HTMLElement).setPointerCapture(e.pointerId);
  };
  grid.querySelectorAll<HTMLButtonElement>('[data-insert-row]').forEach(el=>el.onclick=e=>{
    e.stopPropagation();if(!commitDraft())return;const at=Number(el.dataset.insertRow),s=sheet();
    if(!editableReference()){flash('This is a read-only live list. Edit its source table.');return;}
    if(movingRows){dropRows(movingRows,at);return;}
    requestInsert('row',at,Number(el.closest<HTMLElement>('[data-row-select]')!.dataset.rowSelect));
  });
  grid.querySelectorAll<HTMLButtonElement>('[data-insert-row]').forEach(el=>{
    const index=Number(el.closest<HTMLElement>('[data-row-select]')!.dataset.rowSelect),boundary=Number(el.dataset.insertRow);
    bindMoveBoundaryPreview(el,'row',boundary,index,boundary>index);
  });
  grid.querySelectorAll<HTMLElement>('[data-row-select]').forEach(el=>{
    const select=(e:MouseEvent)=>{
      if((e.target as HTMLElement).closest('button')||!commitDraft())return;
      headerSelection(e,'row',Number(el.dataset.rowSelect));
    };
    el.onclick=select;
    el.querySelector<HTMLElement>('.row-index')!.onclick=e=>{e.stopPropagation();select(e);};
  });
  grid.querySelectorAll<HTMLButtonElement>('[data-move-row]').forEach(el=>{
    const ids=()=>{const at=prepareAxisOperation('row',Number(el.dataset.moveRow));const indices=selectedAxisIndices('row'),block=selectionMode()==='rows'&&indices.includes(at),s=sheet();return summaryMoveMembers(selectionScope?{...s,groups:s.groups.filter(g=>g.table===selectionScope)}:s,'row',s.rows.filter((r,i)=>(block?indices.includes(i):i===at)&&(!gridReference()||gridReference()!.rows.includes(r.id))).map(r=>r.id),selectionScope);};
    el.onclick=e=>{e.stopPropagation();if(!commitDraft()||!sheetAxisSelectionAllowed('Moving rows'))return;try{clearMovePreview();movingRows=movingRows?undefined:ids();movingColumns=undefined;render();}catch(error){flash(error);}};
    el.ondragstart=e=>{e.stopPropagation();if(!commitDraft()||!sheetAxisSelectionAllowed('Moving rows')){e.preventDefault();return;}try{clearMovePreview();movingRows=ids();movingColumns=undefined;refreshSelection();paintMoving();e.dataTransfer?.setData('application/x-fnt-rows',JSON.stringify(movingRows));if(e.dataTransfer)e.dataTransfer.effectAllowed='move';}catch(error){e.preventDefault();flash(error);}};
    el.ondragend=()=>{movingRows=undefined;paintMoving();root.querySelectorAll('.row-drop-before,.row-drop-after').forEach(n=>n.classList.remove('row-drop-before','row-drop-after'));};
  });
  grid.querySelectorAll<HTMLElement>('[data-row-select]').forEach(el=>{
    el.ondragover=e=>{if(!e.dataTransfer?.types.includes('application/x-fnt-rows'))return;e.preventDefault();root.querySelectorAll('.row-drop-before,.row-drop-after').forEach(n=>n.classList.remove('row-drop-before','row-drop-after'));const after=e.clientY>=el.getBoundingClientRect().top+el.getBoundingClientRect().height/2;el.classList.add(after?'row-drop-after':'row-drop-before');const index=Number(el.dataset.rowSelect);showMovePreview('row',index+Number(after),index,after);};
    el.ondrop=e=>{const value=e.dataTransfer?.getData('application/x-fnt-rows');if(!value)return;e.preventDefault();try{const ids:unknown=JSON.parse(value);if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'))throw Error('Invalid row drag.');dropRows(ids,Number(el.dataset.rowSelect)+(el.classList.contains('row-drop-after')?1:0));}catch(error){flash(error);}};
  });
  refreshDropdownControl();
}
function bind(): void {
  const scrolling=root.querySelector<HTMLElement>('#grid-scroll')!,spreadsheet=scrolling.closest<HTMLElement>('.meal-log-spreadsheet')!;
  const actions=[...root.children].flatMap(region=>[...(region===spreadsheet.parentElement?spreadsheet:region).querySelectorAll<HTMLButtonElement>('[data-action]')]);
  actions.forEach(el => el.onclick = () => { void action(el.dataset.action!); });
  // Commit TABLE edits in the action before blur can redraw and detach its button.
  actions.filter(button=>button.dataset.action==='nutrition-convert'||button.dataset.action==='get-nutrition').forEach(button=>{button.onpointerdown=event=>{if(mealPanel?.tableMode&&!arrangingToolbar)event.preventDefault();};});
  tableSelectionControl=mountTableSelection(root.querySelector('.table-selection-control')!,{enabled:()=>tableSelectionMode,target:()=>tableSelectionTarget,choices:[{id:'',name:'Auto'},...allTables(book).filter(table=>table.sheet===sheetId&&(!gridReference()||table.id===gridReference()?.table?.id)).map(table=>({id:table.id,name:table.name}))],choose:id=>{
    tableSelectionTarget=id||undefined;tableSelectionMode=true;refreshTableSelectionControl();rememberView();
  }});
  refreshTableSelectionControl();
  bindTabs();
  const dd=root.querySelector<HTMLButtonElement>('.reference-manager')!;
  dd.setAttribute('aria-pressed',String(!!referenceId));dd.title=referenceId?'Close DD':'Open DD';dd.setAttribute('aria-label',referenceId?'Close DD':'Open DD');
  for(const shortcut of formattingShortcuts){
    const button=root.querySelector<HTMLButtonElement>(`[data-action="${shortcut.action}"]`)!;
    const mac=/Mac|iPhone|iPad/.test(navigator.platform);
    setShortcutHint(button,shortcut.label,[mac?'Cmd':'Ctrl',...(shortcut.alt?[mac?'Option':'Alt']:[]),shortcut.key.toUpperCase()],`Control+${shortcut.alt?'Alt+':''}${shortcut.key} Meta+${shortcut.alt?'Alt+':''}${shortcut.key}`);
  }
  const modifier=/Mac|iPhone|iPad/.test(navigator.platform)?'Cmd':'Ctrl';
  for(const [action,label,key] of [['save','Save','s'],['undo','Undo','z'],['redo','Redo','y'],['find','Find / replace','f'],['copy','Copy','c'],['cut','Cut','x'],['paste','Paste','v'],['select-all','Select all cells','a']]){
    setShortcutHint(root.querySelector<HTMLButtonElement>(`button[data-action="${action}"]`),label,[modifier,key.toUpperCase()],`Control+${key} Meta+${key}`);
  }
  let frame=0;
  closeMoveAutoScroll=mountMoveAutoScroll(scrolling);
  scrolling.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;drawRowWindow?.();stickyTableHeaders?.draw();paintMovePreview();selectionHandles?.refresh();repositionIngredientHints();});},{passive:true});
  scrolling.addEventListener('pointerleave',clearMovePreview);
  scrolling.addEventListener('dragover',e=>{
    const axis=e.dataTransfer?.types.includes('application/x-fnt-rows')?'row':e.dataTransfer?.types.includes('application/x-fnt-columns')?'column':undefined;
    if(!axis)return;
    const group=moveGroupAt(e.target as Element,axis,e.clientX,e.clientY);
    if(group){e.preventDefault();e.stopPropagation();showGroupMovePreview(axis,group);return;}
    const cell=(e.target as Element).closest<HTMLElement>('td[data-r][data-c]');if(!cell)return;e.preventDefault();
    const rect=cell.getBoundingClientRect(),index=Number(axis==='row'?cell.dataset.r:cell.dataset.c),after=axis==='row'?e.clientY>=rect.top+rect.height/2:e.clientX>=rect.left+rect.width/2;
    showMovePreview(axis,index+Number(after),index,after);
  },{capture:true});
  scrolling.addEventListener('drop',e=>{
    const axis=e.dataTransfer?.types.includes('application/x-fnt-rows')?'row':e.dataTransfer?.types.includes('application/x-fnt-columns')?'column':undefined;
    const group=axis?moveGroupAt(e.target as Element,axis,e.clientX,e.clientY):undefined;
    const target:typeof movePreview=group?{axis:axis!,groupId:group,boundary:0,index:0,after:false}:movePreview;if(!target)return;
    const cell=(e.target as Element).closest<HTMLElement>('td[data-r][data-c]');if(!cell&&!target.groupId)return;
    const value=e.dataTransfer?.getData(target.axis==='row'?'application/x-fnt-rows':'application/x-fnt-columns');if(!value)return;
    e.preventDefault();e.stopPropagation();
    try{const ids:unknown=JSON.parse(value);if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'))throw Error('Invalid move drag.');if(target.groupId)dropIntoGroup(target.axis,ids,target.groupId);else if(target.axis==='row')dropRows(ids,target.boundary);else dropColumns(ids,target.boundary);}catch(error){clearMovePreview();flash(error);}
  },{capture:true});
  scrolling.addEventListener('pointerover',e=>{
    const axis=movingRows?'row':movingColumns?'column':undefined;if(!axis)return;
    const group=moveGroupAt(e.target as Element,axis,e.clientX,e.clientY);if(group)showGroupMovePreview(axis,group);
  });
  scrolling.addEventListener('click',e=>{
    const axis=movingRows?'row':movingColumns?'column':undefined;if(!axis)return;
    const group=moveGroupAt(e.target as Element,axis,e.clientX,e.clientY);if(!group)return;
    e.preventDefault();e.stopPropagation();dropIntoGroup(axis,axis==='row'?movingRows!:movingColumns!,group);
  },{capture:true});
  root.querySelector('#grid-scroll')!.addEventListener('pointermove',e=>{
    const event=e as PointerEvent;if(fillSource&&event.pointerId===fillPointer){
      event.preventDefault();const cell=document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('td[data-r]');
      if(cell){anchor={r:Math.min(fillSource.r1,Number(cell.dataset.r)),c:Math.min(fillSource.c1,Number(cell.dataset.c))};selected={r:Math.max(fillSource.r2,Number(cell.dataset.r)),c:Math.max(fillSource.c2,Number(cell.dataset.c))};scheduleSelectionPaint();}return;
    }
    if(!touchSelection||event.pointerId!==touchPointer)return;
    event.preventDefault();const cell=document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('td[data-r]');
    if(cell){const r=Number(cell.dataset.r),c=Number(cell.dataset.c);if(selected.r!==r||selected.c!==c){selected={r,c};scheduleSelectionPaint();}}
  });
  const endTouch=()=>{touchPointer=undefined;touchSelection=false;root.querySelector('.grid')?.classList.remove('touch-select');};
  root.querySelector('#grid-scroll')!.addEventListener('pointerup',()=>{
    if(selectionPaintFrame){cancelAnimationFrame(selectionPaintFrame);selectionPaintFrame=0;refreshSelection();}
    endTouch();if(fillSource){const source=fillSource,target=bounds();fillSource=undefined;fillPointer=undefined;if(JSON.stringify(source)!==JSON.stringify(target))fillSelection('Drag fill',source,target);}
  });
  root.querySelector('#grid-scroll')!.addEventListener('pointercancel',()=>{endTouch();fillSource=undefined;fillPointer=undefined;});
  scrolling.querySelectorAll<HTMLElement>('[data-col]').forEach(el=>{
    const select=(e:MouseEvent)=>{
      if((e.target as HTMLElement).closest('button')||!commitDraft())return;
      headerSelection(e,'column',Number(el.dataset.col));
    };
    el.onclick=select;
    el.querySelector<HTMLElement>('.column-index')!.onclick=e=>{e.stopPropagation();select(e);};
    el.ondblclick=e=>{if((e.target as HTMLElement).closest('button')||(tableSelectionMode||touchInputDevice)&&(e.target as HTMLElement).closest('.column-index'))return;selected={r:Math.min(sheet().rows.length-1,Math.max(0,calendarPlan?selected.r:Number(scrolling.dataset.firstRow??selected.r))),c:Number(el.dataset.col)};anchor={...selected};selectionKind='cells';renameSelectedColumn();};
    el.ondragover=e=>{if(!e.dataTransfer?.types.includes('application/x-fnt-columns'))return;e.preventDefault();root.querySelectorAll('.drop-before,.drop-after').forEach(n=>n.classList.remove('drop-before','drop-after'));const after=e.clientX>=el.getBoundingClientRect().left+el.getBoundingClientRect().width/2;el.classList.add(after?'drop-after':'drop-before');const index=Number(el.dataset.col);showMovePreview('column',index+Number(after),index,after);};
    el.ondrop=e=>{
      e.preventDefault();const data=e.dataTransfer?.getData('application/x-fnt-columns');if(!data)return;
      try{const ids:unknown=JSON.parse(data);if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'))throw Error('Invalid column drag.');dropColumns(ids,Number(el.dataset.col)+(el.classList.contains('drop-after')?1:0));}catch(error){flash(error);}
    };
  });
  scrolling.querySelectorAll<HTMLButtonElement>('[data-move-column]').forEach(el=>{
    el.onpointerdown=()=>el.focus({preventScroll:true});
    const ids=()=>{const c=prepareAxisOperation('column',Number(el.dataset.moveColumn));const indices=selectedAxisIndices('column'),block=selectionMode()==='columns'&&indices.includes(c),s=sheet();return summaryMoveMembers(selectionScope?{...s,groups:s.groups.filter(g=>g.table===selectionScope)}:s,'column',s.columns.filter((column,i)=>(block?indices.includes(i):i===c)&&(!gridReference()||gridReference()!.columns.includes(column.id))).map(column=>column.id),selectionScope);};
    el.onclick=e=>{e.stopPropagation();if(!commitDraft()||!editableReference()||!sheetAxisSelectionAllowed('Moving columns'))return;try{clearMovePreview();movingRows=undefined;movingColumns=movingColumns?undefined:ids();if(movingColumns){if(selectionMode()!=='columns'){extraSelections=[];const at=sheet().columns.findIndex(c=>c.id===movingColumns![0]);anchor={r:0,c:at};selected={r:sheet().rows.length-1,c:at};selectionKind='columns';}renderedTarget=`${sheetId}:${selected.r}`;}render();}catch(error){flash(error);}};
    el.ondragstart=e=>{e.stopPropagation();if(!commitDraft()||!editableReference()||!sheetAxisSelectionAllowed('Moving columns')){e.preventDefault();return;}try{clearMovePreview();movingColumns=ids();movingRows=undefined;refreshSelection();paintMoving();e.dataTransfer?.setData('application/x-fnt-columns',JSON.stringify(movingColumns));if(e.dataTransfer)e.dataTransfer.effectAllowed='move';}catch(error){e.preventDefault();flash(error);}};
    el.ondragend=()=>{movingColumns=undefined;paintMoving();root.querySelectorAll('.drop-before,.drop-after').forEach(n=>n.classList.remove('drop-before','drop-after'));};
  });
  scrolling.querySelectorAll<HTMLButtonElement>('[data-insert-column]').forEach(el=>el.onclick=e=>{
    e.stopPropagation();if(!commitDraft())return;const at=Number(el.dataset.insertColumn);
    if(movingColumns){dropColumns(movingColumns,at);return;}
    if(!editableReference()){flash('Edit the live list source instead.');return;}
    const host=el.closest<HTMLElement>('[data-col]');requestInsert('column',at,host?Number(host.dataset.col):0);
  });
  scrolling.querySelectorAll<HTMLButtonElement>('[data-insert-column]').forEach(el=>{
    const host=el.closest<HTMLElement>('[data-col]'),index=host?Number(host.dataset.col):-1,boundary=Number(el.dataset.insertColumn);
    bindMoveBoundaryPreview(el,'column',boundary,index,index<0||boundary>index);
  });
  bindResizeControls();
  document.querySelector('#formula-form')!.addEventListener('submit',e=>{
    e.preventDefault(); const text=(document.querySelector('#formula') as HTMLTextAreaElement).value;
    if(applyInput(text)&&touchInputDevice){closeCellDropdown?.();hideTouchEditor();root.querySelector<HTMLElement>('#grid-scroll')?.focus({preventScroll:true});}
  });
  const formula=document.querySelector<HTMLTextAreaElement>('#formula')!;
  trackCellTextEditor(formula);
  const keyboardHint=()=>{
    const s=sheet();
    formula.inputMode=inGrid(selected.r,selected.c)&&quantityKeyboardCell(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id)?'decimal':'text';
  };
  formula.onpointerdown=keyboardHint;formula.onfocus=keyboardHint;
  formula.oninput=()=>syncDraft(formula.value,false,touchCell?draftLiteral:false);
  formula.onkeydown=editKey;
  const toggle=root.querySelector<HTMLButtonElement>('.touch-dropdown-toggle')!;
  toggle.onpointerdown=e=>e.preventDefault();
  toggle.onclick=()=>{
    if(closeCellDropdown)closeCellDropdown();else openCellDropdown(undefined,true);
    root.querySelector<HTMLTextAreaElement>('#formula')?.focus({preventScroll:true});
  };
  root.querySelectorAll<HTMLButtonElement>('#formula-form [data-touch-navigation]').forEach(button=>{
    button.onpointerdown=e=>e.preventDefault();
    button.onclick=()=>{
      if(button.disabled||!touchCell||busy||cellTextEdit?.groups.composing)return;
      if(!commitDraft())return;
      closeCellDropdown?.();hideTouchEditor();
      navigateSelection(button.dataset.touchNavigation==='right'?'ArrowRight':button.dataset.touchNavigation==='left'?'ArrowLeft':'ArrowDown');
      beginTouchEdit();
    };
  });
}
function scheduleSelectionPaint():void{
  if(!selectionPaintFrame)selectionPaintFrame=requestAnimationFrame(()=>{selectionPaintFrame=0;refreshSelection();});
}
function inlineSheetName(el:HTMLElement):void {
  const s=allSheets(book).find(s=>s.id===el.dataset.sheet)!;el.draggable=false;
  const input=document.createElement('input');input.value=s.name;input.setAttribute('aria-label','Rename sheet');input.style.width='130px';el.replaceChildren(input);input.focus();input.select();
  let committed=false;
  const commit=()=>{if(committed)return;committed=true;const name=input.value.trim();if(name&&name!==s.name)mutateMetadata('Rename sheet',()=>{if(allSheets(book).some(x=>x.id!==s.id&&x.name.toLowerCase()===name.toLowerCase()))throw Error('Sheet name is already in use.');s.name=name;},[[...sheetPath(s),'name']],true);render();};
  input.onclick=e=>e.stopPropagation();input.onblur=commit;input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();commit();}if(e.key==='Escape'){committed=true;render();}};
}
let navigationSaving:Promise<void>=Promise.resolve(),navigationDirty=false,navigationError:unknown;
function fillSelection(label:string,source:SelectionBounds,target:SelectionBounds):void{
  const s=sheet(),range=confineRange(target);
  if(source.r1===range.r1&&source.r2===range.r2&&source.c1===range.c1&&source.c2===range.c2)return;
  mutate(label,()=>{
    const write=()=>fillCells(book,s,source,range);
    if(referenceId||!isMasterSheet(book,s)){write();return;}
    const context=masterLogging(book,s),fields=new Set([context.date.column,context.marker.column,context.label.column]);
    const columns=s.columns.slice(range.c1,range.c2+1).filter(column=>fields.has(column.id));
    if(!columns.length){write();return;}
    const updates=s.rows.slice(range.r1,range.r2+1).flatMap(row=>columns.map(column=>({row:row.id,column:column.id})));
    const area=captureSelection(s,range,'cells',scopedSelectionTable()),first={row:s.rows[anchor.r].id,column:s.columns[anchor.c].id},last={row:s.rows[selected.r].id,column:s.columns[selected.c].id};
    editMasterDayInputs(book,s,updates,write);
    const positions=new Map(s.rows.map((row,index)=>[row.id,index]));
    anchor={r:positions.get(first.row)!,c:s.columns.findIndex(column=>column.id===first.column)};
    selected={r:positions.get(last.row)!,c:s.columns.findIndex(column=>column.id===last.column)};
    const members=new Set(area.rows),columnsSelected=new Set(area.columns),b=bounds();
    extraSelections=[];
    if(b.r2-b.r1+1!==members.size||b.c2-b.c1+1!==columnsSelected.size||s.rows.slice(b.r1,b.r2+1).some(row=>!members.has(row.id))||s.columns.slice(b.c1,b.c2+1).some(column=>!columnsSelected.has(column.id))){extraSelections=[area];selected={...anchor};}
    scrollTarget=calendarPlan?{row:selected.r,contextRows:0,align:'nearest'}:selected.r;
  });
}
function openSelectionMenu(x:number,y:number):void{
  if(busy||!commitDraft())return;
  closeSelectionMenu?.();closeCellDropdown?.();hideTouchEditor();
  const menu=document.createElement('div'),controller=new AbortController(),signal=controller.signal;
  menu.className='tab-context-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Selection commands');
  const close=()=>{controller.abort();menu.remove();if(closeSelectionMenu===close)closeSelectionMenu=undefined;};
  closeSelectionMenu=close;
  const command=(label:string,run:()=>void,disabled=false)=>{
    const button=document.createElement('button');button.type='button';button.textContent=label;button.disabled=disabled;button.setAttribute('role','menuitem');
    button.onclick=()=>{close();run();};menu.append(button);
  };
  const writable=editableReference(),kind=selectionMode();
  command('Copy',()=>{void selectionClipboard('copy');});
  command('Paste',()=>{void selectionClipboard('paste');},!writable);
  command('Cut',()=>{void selectionClipboard('cut');},!writable);
  if(kind==='cells'){
    command('Clear',()=>deleteSelection(false),!writable);
    command('Autofill',()=>{
      if(!commitDraft())return;
      const target=requireRectangle('Autofill');if(!target)return;
      const source={r1:anchor.r,r2:anchor.r,c1:anchor.c,c2:anchor.c};
      fillSelection('Autofill',source,target);
    },!writable);
  }
  else{
    const axis=kind==='rows'?'row':'column',b=bounds(),grouped=groupingSelection('summary',axis).targets.length>0;
    command(grouped?'Ungroup':'Group',()=>toggleSelectedGroup('summary',axis),!writable);
    if(axis==='row')command('Duplicate',duplicateSelectedRows,!writable);
    command('Delete',()=>confirmAction(`Delete selected ${kind}?`,'References to deleted cells become explicit errors. Undo restores the selection.',()=>deleteSelection(true)),!writable);
    command(axis==='row'?'Insert above':'Insert left',()=>requestInsert(axis,axis==='row'?b.r1:b.c1),!writable);
    command(axis==='row'?'Insert below':'Insert right',()=>requestInsert(axis,(axis==='row'?b.r2:b.c2)+1),!writable);
    const s=sheet(),items=axis==='row'?s.rows:s.columns,ids=selectedAxisIndices(axis).map(i=>items[i].id);
    const current=axis==='row'?pinnedRows.get(s.id)??[]:s.columns.filter(column=>column.pinned).map(column=>column.id),allPinned=ids.every(id=>current.includes(id));
    command(allPinned?'Unpin':'Pin',()=>{
      if(axis==='row'){
        pinnedRows.set(s.id,allPinned?current.filter(id=>!ids.includes(id)):[...new Set([...current,...ids])]);render({preserveViewport:true});
      }else mutate(allPinned?'Unpin columns':'Pin columns',()=>{
        for(const column of s.columns)if(ids.includes(column.id)){if(allPinned)delete column.pinned;else column.pinned=true;}
      });
    },axis==='column'&&!writable);
  }
  document.body.append(menu);
  const viewport=window.visualViewport;
  const position=()=>{
    const left=viewport?.offsetLeft??0,top=viewport?.offsetTop??0,width=viewport?.width??innerWidth,height=viewport?.height??innerHeight;
    menu.style.maxHeight=Math.max(0,height-20)+'px';menu.style.overflowY='auto';
    const box=menu.getBoundingClientRect();
    menu.style.left=Math.max(left+10,Math.min(x,left+width-box.width-10))+'px';
    menu.style.top=Math.max(top+10,Math.min(y-box.height-8,top+height-box.height-10))+'px';
  };
  position();
  document.addEventListener('pointerdown',event=>{if(!menu.contains(event.target as Node))close();},{capture:true,signal});
  document.addEventListener('wheel',event=>{if(!menu.contains(event.target as Node))close();},{capture:true,passive:true,signal});
  document.addEventListener('scroll',event=>{if(!menu.contains(event.target as Node))position();},{capture:true,signal});
  window.addEventListener('resize',position,{signal});viewport?.addEventListener('resize',position,{signal});viewport?.addEventListener('scroll',position,{signal});
  menu.onkeydown=event=>{
    event.stopPropagation();
    const buttons=[...menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')],index=buttons.indexOf(document.activeElement as HTMLButtonElement);
    if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      event.preventDefault();buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus({preventScroll:true});
    }else if(event.key==='Escape'||event.key==='Tab'){if(event.key==='Escape')event.preventDefault();close();root.querySelector<HTMLElement>('#grid-scroll')?.focus({preventScroll:true});}
  };
}
async function selectionClipboard(kind:'copy'|'cut'|'paste'):Promise<void>{
  if(busy||!commitDraft())return;
  if(kind!=='paste'){
    if(!copyCells(kind==='cut'))return;
    const text=copiedText(copied!);
    try{
      if(!navigator.clipboard?.writeText)throw Error('System clipboard access is unavailable.');
      await navigator.clipboard.writeText(text);
    }catch(error){flash(`${kind==='cut'?'Cut':'Copied'} in Fnt only. ${error instanceof Error?error.message:String(error)}`);}
    return;
  }
  const source=book,interaction=clipboardInteraction;
  const context=()=>JSON.stringify([referenceId,sheetId,selected,anchor,selectionKind,selectionScope,extraSelections,generation]);
  const identity=context();
  const valid=(fallback?:HTMLDialogElement)=>{
    const activeDialog=document.querySelector('dialog[open]');
    const unchanged=book===source&&identity===context()&&!busy&&draft===undefined&&!expandedEditor&&!touchCell&&
      (fallback?fallback.isConnected&&fallback.open&&activeDialog===fallback:interaction===clipboardInteraction&&!activeDialog);
    if(!unchanged)flash('The selection or editor changed while pasting. Tap Paste again.');
    return unchanged;
  };
  let text:string;
  try{
    if(!navigator.clipboard?.readText)throw Error('System clipboard access is unavailable.');
    text=await navigator.clipboard.readText();
  }catch(error){
    if(!valid())return;
    dialog('Paste',`<p>${esc(error instanceof Error?error.message:String(error))} Press and hold in this field to paste using your device.</p><form><label>Paste data<textarea id="selection-paste" rows="5"></textarea></label><div class="button-row"><button type="submit" class="primary">Paste</button>${copied?'<button type="button" id="paste-fnt-copy">Paste Fnt copy</button>':''}</div></form>`,d=>{
      d.querySelector('form')!.onsubmit=event=>{event.preventDefault();if(!valid(d))return;const text=d.querySelector<HTMLTextAreaElement>('#selection-paste')!.value;d.close();pasteText(text);};
      d.querySelector<HTMLButtonElement>('#paste-fnt-copy')?.addEventListener('click',()=>{if(!valid(d))return;d.close();pasteCells();});
    });
    return;
  }
  if(!valid())return;
  if(copied&&text===copiedText(copied))pasteCells();else pasteText(text);
}
function refreshSelection(closeDropdown=true,updateStatus=true,paintHandles=true):void {
  if(closeDropdown)closeSelectionMenu?.();
  if(closeDropdown)closeCellDropdown?.();
  if(selectionKind==='cells')selectionScope=tableSelectionMode?tableAt(book,sheetId,sheet().rows[selected.r].id,sheet().columns[selected.c].id)?.id:undefined;
  const grid=root.querySelector('.grid');for(const mode of ['cells','rows','columns'])grid?.classList.toggle(`selection-${mode}`,mode===selectionKind);
  renderedTarget=`${sheetId}:${selected.r}`;
  const b=bounds(),ranges=currentSelections();
  root.querySelectorAll<HTMLElement>('td[data-r]').forEach(el=>{
    const r=Number(el.dataset.r),c=Number(el.dataset.c),paint=selectionPaintPosition(r,c,Number(el.dataset.displayR??el.dataset.r),Number(el.dataset.displayC??el.dataset.c));
    el.classList.toggle('selected',ranges.some(b=>paint.r>=b.r1&&paint.r<=b.r2&&paint.c>=b.c1&&paint.c<=b.c2));
    el.classList.toggle('active',r===selected.r&&c===selected.c);
  });
  root.querySelectorAll<HTMLElement>('[data-col]').forEach(el=>{const c=Number(el.dataset.col);el.classList.toggle('column-selected',ranges.some(b=>c>=b.c1&&c<=b.c2));});
  root.querySelectorAll<HTMLElement>('[data-row-select]').forEach(el=>{const r=Number(el.dataset.rowSelect);el.classList.toggle('row-selected',ranges.some(b=>r>=b.r1&&r<=b.r2));});
  const fill=root.querySelector('[data-fill-handle]'),last=root.querySelector(`td[data-r="${selectionKind==='cells'?b.r1:b.r2}"][data-c="${b.c2}"]`);if(fill&&last&&!last.querySelector('textarea')&&last.lastChild!==fill)last.append(fill);
  refreshDropdownControl();
  if(touchCell&&!touchTargetSelected())hideTouchEditor();
  const formula=root.querySelector<HTMLTextAreaElement>('#formula'),value=inGrid(selected.r,selected.c)?draft??inputText(current()):'';if(formula){if(formula.value!==value)formula.value=value;resizeExerciseEditor(formula);}
  const address=root.querySelector('.address'),addressText=`${letters(selected.c)}${selected.r+1}`;if(address&&address.textContent!==addressText)address.textContent=addressText;
  const count=root.querySelector('.selection-count'),countText=`${selectionCount(ranges)} cells`;if(count&&count.textContent!==countText)count.textContent=countText;
  refreshTableSelectionControl();
  const visited=tableAt(book,sheetId,sheet().rows[selected.r].id,sheet().columns[selected.c].id)?.id;
  if(visited!==lastVisitedTable){
    if(visited&&!openingExistingData){
      const previous=book.tableActivity?.[visited]?.visits??0,id=book.id,session=captureNutritionSession();
      if(checkNutritionSession(session)){
        lastVisitedTable=visited;
        recordTableVisit(book,visited);navigationDirty=true;
        navigationSaving=navigationSaving.then(async()=>{
          assertNutritionSession(session,true);
          const visits=await store.visit(id,visited,previous);
          assertNutritionSession(session,true);
          if(book.id===id)book.tableActivity={...book.tableActivity,[visited]:{...book.tableActivity?.[visited],visits:Math.max(book.tableActivity?.[visited]?.visits??0,visits)}};
        }).catch(e=>{navigationError=e;status='Navigation preferences NOT SAVED';flash(e);});
      }
    }else lastVisitedTable=visited;
  }
  if(updateStatus)renderStatus();
  rememberView();
  if(paintHandles)selectionHandles?.refresh();
}
function updateCalculationState():void{
  const slot=root.querySelector<HTMLElement>('#calculation-state');if(!slot||!book)return;
  const s=sheet(),row=s.rows[selected.r].id,column=s.columns[selected.c].id,cell=getCell(s,row,column),table=tableAt(book,s.id,row,column);
  const possible=!!cell.calculation||!!table&&table.header!==row&&table.rows.some(id=>!!(getCell(s,id,column).formula??getCell(s,id,column).calculation));
  const diagnosis=quantityDiagnostic(book,s,row,column,engine);
  slot.innerHTML=cell.formula||possible?`<span class="${diagnosis?'bad':''}" title="${esc(diagnosis??(cell.formula?'Calculated from the editable formula':'Manual value; a calculation can be restored'))}">${draft!==undefined?'Editing':cell.formula?'Calculated':'Manual'}</span>${!cell.formula&&possible&&draft===undefined?'<button type="button" aria-label="Restore calculation" title="Restore calculation" id="restore-calculation">Restore</button>':''}`:'';
  const restore=slot.querySelector<HTMLButtonElement>('#restore-calculation');
  if(restore)restore.onclick=restoreSelectedCalculation;
}
function restoreSelectedCalculation():void{
  if(busy||!commitDraft())return;
  const s=sheet(),row=s.rows[selected.r].id,column=s.columns[selected.c].id;
  try{
    const options=columnCalculations(book,s,row,column,engine);
    if(!options.length)throw Error('No matching calculation remains. Enter a formula, or restore a recovery checkpoint.');
    const apply=(at:number)=>mutate('Restore calculation',()=>restoreCalculation(book,s,row,column,options[at].formula));
    if(options.length===1){apply(0);return;}
    dialog('Choose column calculation',`<p>This column has different formulas. Choose explicitly; existing values are not changed until Restore.</p><select id="calculation-source">${options.map((o,i)=>`<option value="${i}">From row ${s.rows.findIndex(r=>r.id===o.row)+1}</option>`).join('')}</select><pre id="calculation-preview"></pre><button id="apply-calculation" class="primary">Restore</button>`,d=>{
      const source=d.querySelector<HTMLSelectElement>('#calculation-source')!,preview=()=>{d.querySelector('#calculation-preview')!.textContent=displayFormula(options[Number(source.value)].formula,book);};
      source.onchange=preview;preview();d.querySelector<HTMLButtonElement>('#apply-calculation')!.onclick=()=>{apply(Number(source.value));d.close();};
    });
  }catch(e){flash(e);}
}
function dropColumns(ids:string[],boundary:number):void {
  if(!sheetAxisSelectionAllowed('Moving columns'))return;
  if(!editableReference()){flash('Edit the live list source instead.');return;}
  const owner=scopedSelectionTable();if(owner){runTableEdit(owner.id,'column',{kind:'move',ids,boundary:projectedBoundary(owner.id,'column',boundary)},'Move table columns');return;}
  movingColumns=undefined;
  extraSelections=[];
  mutate('Move columns',()=>{
    const group=moveTargetGroups(sheet(),'column',ids,boundary).filter(g=>g.collapsed).sort((a,b)=>a.members.length-b.members.length)[0];
    const at=group?moveIntoGroup(book,sheet(),'column',ids,group.id):moveColumns(book,sheet(),ids,boundary);anchor={r:0,c:at};selected={r:sheet().rows.length-1,c:at+ids.length-1};selectionKind='columns';
    renderedTarget=`${sheetId}:${selected.r}`;scrollTarget=undefined;
  });
  bindResizeControls();
}
function exerciseSelected():boolean{
  const s=sheet();
  return!referenceId&&inGrid(selected.r,selected.c)&&exerciseCellReader(s.rows[selected.r].id,s.columns[selected.c].id);
}
function resizeExerciseEditor(input:HTMLTextAreaElement):void{
  const formula=input.id==='formula',multiline=formula?touchInputDevice&&inGrid(selected.r,selected.c):exerciseSelected();
  const hint=multiline?'enter':'done';if(input.enterKeyHint!==hint)input.enterKeyHint=hint;
  if(!multiline){
    input.classList.remove('multiline-cell-editor');input.style.removeProperty('height');
    pendingExerciseEditors.delete(input);return;
  }
  input.classList.add('multiline-cell-editor');pendingExerciseEditors.add(input);
  if(exerciseEditorFrame)return;
  exerciseEditorFrame=requestAnimationFrame(()=>{
    exerciseEditorFrame=0;
    const editors=[...pendingExerciseEditors].filter(input=>input.isConnected&&input.classList.contains('multiline-cell-editor'));
    pendingExerciseEditors.clear();
    if(!editors.length)return;
    const maximum=Math.max(44,(touchInputDevice?touchViewport().height:innerHeight)/2);
    for(const input of editors)input.style.height='auto';
    const heights=editors.map(input=>{
      const style=getComputedStyle(input),border=parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth),padding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
      return Math.min(input.scrollHeight+border,input.id==='formula'?parseFloat(style.lineHeight)*5+padding+border:maximum);
    });
    editors.forEach((input,index)=>{input.style.height=heights[index]+'px';});
    for(const input of editors)if(input.classList.contains('cell-inline-editor'))measureEditedRow?.(input);
    if(touchCell)positionTouchEditor(true);
  });
}
function cellTextTarget():string {
  const s=sheet();
  return JSON.stringify([book.id,sheetId,referenceId,s.rows[selected.r]?.id,s.columns[selected.c]?.id]);
}
function ensureCellTextEdit():CellTextEdit {
  const target=cellTextTarget();
  if(!cellTextEdit||cellTextEdit.target!==target)cellTextEdit={target,groups:new TextEditGroups(),modes:[],redoModes:[]};
  return cellTextEdit;
}
function activeCellTextEdit():CellTextEdit|undefined {
  const edit=cellTextEdit;
  return draft!==undefined&&edit?.target===cellTextTarget()&&(edit.groups.undoCount||edit.groups.redoCount||edit.groups.composing)?edit:undefined;
}
function captureCellTextCommit(text:string,literal:boolean):CellTextCommit|undefined {
  for(const binding of cellTextBindings.values())binding.flush();
  const edit=activeCellTextEdit();if(!edit)return;
  const snapshot=edit.groups.snapshot(),modes=edit.modes.map(mode=>({...mode})),redoModes=edit.redoModes.map(mode=>({...mode}));
  const current=snapshot.undo.at(-1)?.after??snapshot.redo[0]?.before;
  const mode=modes.at(-1)?.after??redoModes.at(-1)?.before;
  if(!current||mode===undefined||!edit.originMode)throw Error('The cell text checkpoints have lost their current or original mode.');
  const input=edit.editor?.isConnected?edit.editor:undefined,rawText=draft??text;
  const restore:TextEditState=input?.value===rawText?textInputState(input):current.value===rawText?{...current}:{value:rawText,start:rawText.length,end:rawText.length,direction:'none'};
  if(current.value!==text||mode!==literal){
    const after:TextEditState=input?.value===text?textInputState(input):{value:text,start:text.length,end:text.length,direction:'none'};
    snapshot.undo.push({before:{...current},after,kind:'standalone'});snapshot.redo.length=0;delete snapshot.lastMove;
    modes.push({before:mode,after:literal});redoModes.length=0;
    if(snapshot.undo.length>undoLimit){snapshot.undo.shift();modes.shift();snapshot.discarded++;}
  }
  const s=sheet(),editor=edit.editor?.id==='formula'?'formula':edit.editor?.id==='cell-editor'?'expanded':'inline';
  return{
    kind:'cell',
    capture:captureCommittedTextHistory({book:book.id,sheet:s.id,row:s.rows[selected.r].id,column:s.columns[selected.c].id,reference:referenceId,editor},snapshot,modes,redoModes,edit.originMode),
    edit,history:{...currentUndoHistory(),undo:[...undo],redo:[...redo]},generation,epoch:undoHistoryEpoch,rawText,literal,restore,
    selection:{selected:{...selected},anchor:{...anchor},scrollTarget:typeof scrollTarget==='object'?{...scrollTarget}:scrollTarget}
  };
}
function continueMealTextEdit(input:MealLogTextChange['input'],row:string,field:MealLogInputField):boolean {
  const owner=mealTextOwner,text=owner?.entry.textHistory,target=text?.target,day=input.dataset.logDay??mealDay;
  return !!owner&&owner.input===input&&owner.generation===generation&&owner.epoch===undoHistoryEpoch&&
    undo.at(-1)===owner.entry&&!redo.length&&!!text&&!text.lastMove&&text.cursor===text.points.length-1&&
    target?.book===book.id&&target.sheet===sheetId&&target.row===row&&target.meal?.day===day&&target.meal?.field===field;
}
function captureMealTextCommit(row:string,column:string,field:Exclude<MealLogInputField,'raw'>,change:MealLogTextChange):MealTextCommit|undefined {
  if(!change.changes.length)return;
  const input=change.input,first=change.changes[0],previous=!first.newGroup&&continueMealTextEdit(input,row,field)?mealTextOwner!.entry:undefined;
  if(first.newGroup&&mealTextFailure?.input===input&&first.group.before.value!==mealTextFailure.acceptedText){
    throw Error('The previous Meal log write was not recorded. Copy the text you want to keep, then reopen the field before retrying.');
  }
  if(!first.newGroup&&!previous)throw Error('The active Meal log group changed before this write. Review the field before retrying.');
  if(input.value!==change.after.value||input.dataset.logRow!==row||input.dataset.logField!==field)throw Error('The Meal log editor changed before its text could be captured.');
  const s=sheet(),day=input.dataset.logDay??mealDay;assertMealLogTextTarget(book,s,row,column,field,day);
  const literal=field==='food'||field==='unit'||field==='notes'||field==='dayExercise';
  const top=undo.at(-1)?.textHistory,target=top?.target;
  const current=top&&target?.editor==='meal'&&target.book===book.id&&target.sheet===s.id&&target.row===row&&target.column===column&&
    target.meal?.day===day&&target.meal?.field===field?currentTextHistoryPoint(top):undefined;
  const origin=previous?.textHistory?.points.at(-2)??(current?.value===first.group.before.value?current:undefined),beforeLiteral=origin?.literal??literal;
  if(origin&&origin.value!==first.group.before.value)throw Error('The active Meal log group lost its original text.');
  const groups=change.changes.map(change=>change.group),modes=groups.map((_,index)=>({before:index?literal:beforeLiteral,after:literal}));
  const capture=captureCommittedTextHistory({book:book.id,sheet:s.id,row,column,editor:'meal',meal:{day,field}},{
    origin:first.group.before,undo:groups,redo:[],discarded:0
  },modes,[],{literal:beforeLiteral,...(origin?.draft!==undefined?{draft:origin.draft}:{})});
  return{kind:'meal',capture,input,previous,history:{...currentUndoHistory(),undo:[...undo],redo:[...redo]},
    generation,epoch:undoHistoryEpoch,rawText:change.after.value,literal,restore:{...change.after},
    selection:{selected:{...selected},anchor:{...anchor},scrollTarget:typeof scrollTarget==='object'?{...scrollTarget}:scrollTarget}};
}
function rememberMealTextCommit(commit:MealTextCommit):void {
  const entry=undo.at(-1),text=entry?.textHistory,target=text?.target,captured=commit.capture.target;
  const recorded=entry&&entry!==commit.history.undo.at(-1)&&text&&commit.input.isConnected&&target?.editor==='meal'&&target.book===captured.book&&
    target.sheet===captured.sheet&&target.row===captured.row&&target.column===captured.column&&
    target.meal?.day===captured.meal?.day&&target.meal?.field===captured.meal?.field&&
    currentTextHistoryPoint(text).value===commit.rawText;
  if(recorded&&entry&&text){
    rememberCommittedTextEditor(text.target,currentTextHistoryPoint(text),{stack:'undo',cursor:text.cursor},commit.input);
    mealTextOwner={input:commit.input,entry,generation,epoch:undoHistoryEpoch};mealTextFailure=undefined;
  }
  else mealTextFailure={input:commit.input,acceptedText:commit.previous?.textHistory?currentTextHistoryPoint(commit.previous.textHistory).value:commit.capture.points[0].value};
}
function assertCellTextCommit(commit:TextCommit):void {
  if(book.id!==commit.capture.target.book||generation!==commit.generation||undoHistoryEpoch!==commit.epoch||
    (commit.kind==='cell'?cellTextEdit!==commit.edit:
      !commit.input.isConnected||!mealPanel?.element.contains(commit.input)||commit.input.value!==commit.rawText||
      commit.input.dataset.logRow!==commit.capture.target.row||commit.input.dataset.logField!==commit.capture.target.meal?.field)||
    undo.length!==commit.history.undo.length||redo.length!==commit.history.redo.length||
    undo.some((entry,index)=>entry!==commit.history.undo[index])||redo.some((entry,index)=>entry!==commit.history.redo[index])){
    throw Error('The workbook or text history changed while this edit was being applied. Review the current cell before retrying.');
  }
}
function retainCellTextCommit(commit:TextCommit):void {
  pushNativeUndo({patch:[]},commit);undoNavigationChanged();
}
function restoreCellTextCommitSelection(commit:TextCommit):void {
  if(book.id!==commit.capture.target.book)return;
  selected={...commit.selection.selected};anchor={...commit.selection.anchor};scrollTarget=commit.selection.scrollTarget;
}
function restoreCellTextCommit(commit:TextCommit):void {
  if(commit.kind==='meal'){
    if(book.id===commit.capture.target.book&&commit.input.isConnected&&commit.input.value===commit.restore.value){
      try{restoreTextSelection(commit.input,commit.restore);}catch(error){flash(error);}
    }
    return;
  }
  if(book.id!==commit.capture.target.book||cellTextTarget()!==commit.edit.target||cellTextEdit&&cellTextEdit!==commit.edit)return;
  cellTextEdit=commit.edit;syncDraft(commit.rawText,false,commit.literal);
  const input=commit.capture.target.editor==='formula'?root.querySelector<HTMLTextAreaElement>('#formula'):expandedEditor?.input??root.querySelector<HTMLTextAreaElement>('.cell-inline-editor');
  if(input){
    commit.edit.editor=input;
    try{
      restoreTextSelection(input,commit.restore);
      const stack=commit.capture.options.cursor===0?'redo':'undo',text=(stack==='undo'?undo:redo).at(-1)?.textHistory;
      if(text&&currentTextHistoryPoint(text).value===commit.rawText&&
        (['book','sheet','row','column','reference','editor'] as const).every(key=>text.target[key]===commit.capture.target[key])){
        rememberCommittedTextEditor(text.target,commit.restore,{stack,cursor:text.cursor},input);undoNavigationChanged();
      }
    }catch(error){flash(error);}
  }
}
function recordCellTextModes(edit:CellTextEdit,changes:TextEditChange[],before:boolean,after:boolean):void {
  if(!changes.length)return;
  edit.originMode??={literal:before};
  edit.redoModes.length=0;
  for(const change of changes){
    if(change.newGroup)edit.modes.push({before,after});
    else{
      const last=edit.modes.at(-1);if(!last)throw Error('The cell text history no longer matches this editor.');
      last.after=after;
    }
    before=after;
  }
  if(edit.modes.length>undoLimit)edit.modes.splice(0,edit.modes.length-undoLimit);
}
function disposeDetachedCellTextEditors():void {
  for(const [input,binding]of cellTextBindings)if(!input.isConnected){binding.dispose();cellTextBindings.delete(input);}
}
function trackCellTextEditor(input:HTMLTextAreaElement,signal?:AbortSignal):void {
  if(cellTextBindings.has(input))return;
  cellTextBindings.set(input,trackTextInput(input,{
    groups:()=>ensureCellTextEdit().groups,error:flash,
    capture:()=>{
      const edit=ensureCellTextEdit(),before=draftLiteral;edit.editor=input;
      return change=>{
        if(cellTextEdit!==edit)return;
        recordCellTextModes(edit,change.changes,before,draftLiteral);
        if(change.inputType==='insertFromComposition')renderSaveStatus();
      };
    }
  },signal));
  if(signal?.aborted)cellTextBindings.delete(input);
  else signal?.addEventListener('abort',()=>cellTextBindings.delete(input),{once:true});
}
function historyAvailable(action:'undo'|'redo'):boolean {
  if(mealPanel?.composing())return false;
  const edit=activeCellTextEdit();
  if(edit){
    if(edit.groups.composing)return false;
    return action==='redo'?edit.groups.canRedo:edit.groups.canUndo||!edit.groups.discardedCount&&!!undo.length;
  }
  const text=undo.at(-1)?.textHistory;
  return action==='undo'?!!undo.length:!!redo.length||!!text&&text.cursor<text.points.length-1;
}
function restoreCellTextHistory(action:'undo'|'redo'):'none'|'handled'|'bridged' {
  const edit=activeCellTextEdit();if(!edit)return'none';
  const from=action==='undo'?edit.modes:edit.redoModes,to=action==='undo'?edit.redoModes:edit.modes;
  if(edit.groups.composing)return'handled';
  if(!(action==='undo'?edit.groups.canUndo:edit.groups.canRedo)){
    if(action==='redo'||edit.groups.discardedCount||!undo.length)return'handled';
    try{
      const commit=captureCellTextCommit(draft!,draftLiteral);
      if(!commit)throw Error('The cell text checkpoints are no longer available.');
      retainCellTextCommit(commit);
    }catch(error){flash(error);return'handled';}
    draft=undefined;draftLiteral=false;cellTextEdit=undefined;return'bridged';
  }
  const mode=from.at(-1);
  if(!mode){flash('The cell text history no longer matches this editor.');return'handled';}
  const state=action==='undo'?edit.groups.undo():edit.groups.redo();
  if(!state)return'handled';
  from.pop();to.push(mode);
  syncDraft(state.value,false,action==='undo'?mode.before:mode.after);
  refreshCellDropdown?.();
  const input=edit.editor?.isConnected?edit.editor:expandedEditor?.input??root.querySelector<HTMLTextAreaElement>('.cell-inline-editor')??root.querySelector<HTMLTextAreaElement>('#formula');
  if(input){try{restoreTextSelection(input,state);}catch(error){flash(error);}}
  else flash('The cell editor is no longer available. Reopen the cell to continue editing.');
  renderSaveStatus();return'handled';
}
function restoreCommittedCellEditor(target:TextHistoryTarget,point:TextHistoryPoint,position:Pick<UndoTextEditor,'stack'|'cursor'>):void {
  const destination=cellTextTargetSheet(book,target);
  closeExpandedEditor();hideTouchEditor();closeCellDropdown?.();
  if(sheetId!==target.sheet||referenceId!==target.reference)rememberView();
  if(target.reference&&!referenceId){
    const grid=root.querySelector<HTMLElement>('#grid-scroll');
    workbookView={sheet:sheetId,selected:{...selected},anchor:{...anchor},kind:selectionKind,scope:selectionScope,tableMode:tableSelectionMode,target:tableSelectionTarget,scroll:grid?.scrollTop??0,left:grid?.scrollLeft??0};
  }else if(!target.reference)workbookView=undefined;
  sheetId=target.sheet;referenceId=target.reference;referenceNotice='';
  selected={r:destination.rows.findIndex(row=>row.id===target.row),c:destination.columns.findIndex(column=>column.id===target.column)};
  anchor={...selected};selectionKind='cells';selectionScope=undefined;extraSelections=[];tableSelectionMode=false;tableSelectionTarget=undefined;
  movingRows=movingColumns=undefined;extendHeaderSelection=false;page=Math.floor(selected.r/60);scrollTarget={row:selected.r,contextRows:0,align:'nearest'};
  draft=undefined;draftLiteral=false;cellTextEdit=undefined;error=point.draft??'';render();
  if(target.editor==='meal'){
    try{
      if(!target.meal)throw Error('The saved Meal log text target is incomplete.');
      mealTextOwner=undefined;mealTextFailure=undefined;
      openMealLog('formal',{...target.meal,row:target.row});
      if(!mealPanel)throw Error('The saved Meal log panel could not reopen.');
      mealPanel.restoreTextEditor(target.meal.day,target.row,target.meal.field,point,point.draft!==undefined);
      const input=document.activeElement;
      if(!(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)||!mealPanel.element.contains(input)||
        input.dataset.logRow!==target.row||input.dataset.logField!==target.meal.field)throw Error('The saved Meal log editor could not receive focus.');
      rememberCommittedTextEditor(target,point,position,input);
    }catch(error){flash(error);}
    renderSaveStatus();return;
  }
  if(target.editor==='expanded')openEditor();
  syncDraft(point.value,false,point.literal);
  const edit=ensureCellTextEdit();edit.originMode={literal:point.literal,...(point.draft!==undefined?{draft:point.draft}:{})};edit.committed={value:point.value,literal:point.literal};
  const input=target.editor==='formula'?root.querySelector<HTMLTextAreaElement>('#formula'):expandedEditor?.input??root.querySelector<HTMLTextAreaElement>('.cell-inline-editor')??root.querySelector<HTMLTextAreaElement>('#formula');
  if(!input){flash('The saved text was restored, but its editor is unavailable. Reopen the cell to continue.');return;}
  edit.editor=input;
  try{restoreTextSelection(input,point);rememberCommittedTextEditor(target,point,position,input);}catch(error){flash(error);}
  renderSaveStatus();
}
function restoreCurrentCommittedCellEditor():boolean {
  const stack=undo.at(-1)?.textHistory?'undo':'redo',entry=(stack==='undo'?undo:redo).at(-1);
  if(!entry?.textHistory)return false;
  try{restoreCommittedCellEditor(entry.textHistory.target,currentTextHistoryPoint(entry.textHistory),{stack,cursor:entry.textHistory.cursor});return true;}
  catch(error){flash(error);return false;}
}
function matchesSavedTextEditorTarget():boolean {
  const target=committedTextEditor?.target,s=sheet();
  return!!target&&book.id===target.book&&sheetId===target.sheet&&referenceId===target.reference&&s.rows[selected.r]?.id===target.row&&s.columns[selected.c]?.id===target.column;
}
function restoreSavedCommittedTextEditor():void {
  const saved=committedTextEditor;
  if(!saved||busy||draft!==undefined||document.querySelector('dialog[open]')||!matchesSavedTextEditorTarget())return;
  const target=saved.target;
  const previousError=error;
  try{
    validateCommittedTextHistory(currentUndoHistory());
    const text=(saved.stack==='undo'?undo:redo).at(-1)?.textHistory;
    if(!text)throw Error('The saved active text editor is no longer available.');
    const point={...currentTextHistoryPoint(text),start:saved.start,end:saved.end,direction:saved.direction};
    restoreCommittedCellEditor(target,point,{stack:saved.stack,cursor:saved.cursor});
  }catch(error){flash(error);}
  if(previousError)flash(error&&error!==previousError?`${previousError} ${error}`:previousError);
}
function restoreCommittedTextHistory(direction:'undo'|'redo'):boolean {
  const before=book,revision=book.revision;
  const top=undo.at(-1)?.textHistory,partial=!!top&&top.cursor<top.points.length-1;
  const source=(direction==='undo'||partial?undo:redo).at(-1)?.textHistory;
  if(!source)return false;
  const target=source.target;
  let moved:ReturnType<typeof moveCommittedTextHistory>;
  try{
    moved=moveCommittedTextHistory(book,currentUndoHistory(),direction,prepareCellTextCheckpoint);
    if(!moved)return false;
    cellTextTargetSheet(moved.book,target);
    if(moved.forward){
      if('cells'in moved.forward)validateCellChanges(moved.book,moved.forward.cells);
      else if(layoutHistory(moved.forward))validateBookMetadata(moved.book);
      else validateBook(moved.book);
    }
    validateCommittedTextHistory(moved.history);
  }catch(error){flash(error);return true;}
  book=moved.book;applyUndoHistory(moved.history);
  if(moved.forward)finishUndoTransition(direction,before,moved.forward,clone(moved.forward),revision);
  else undoNavigationChanged();
  const stack=direction==='undo'&&source.cursor===1?'redo':'undo',text=(stack==='undo'?moved.history.undo:moved.history.redo).at(-1)?.textHistory;
  if(!text){flash('The restored text checkpoint is no longer available.');return true;}
  restoreCommittedCellEditor(target,moved.point,{stack,cursor:text.cursor});return true;
}
function finishUndoTransition(name:'undo'|'redo',before:Workbook,previous:History,forward:History,revision:number):void {
  const layoutOnly=layoutHistory(previous);
  const cellChanges=layoutOnly?[]:'cells'in previous?previous.cells:'patch'in previous&&previous.patch.every(p=>p.path.length>1&&!(p.path.includes('cells')&&p.path.at(-1)==='cells'))?previous.patch.flatMap(p=>{
    const at=p.path.indexOf('cells');if(at<0)return[];
    const index=Number(p.path[at-1]),s=p.path[0]==='sheets'?before.sheets[index]:before.dropdownData?.sheets[index];
    return s?[{sheet:s.id,key:String(p.path[at+1])}]:[];
  }):undefined;
  recordTableEdits(before,book,cellChanges);
  scopedChanges.push(capturePatch(book,[['tableActivity']]));
  const reset='cells'in previous?!engine.rebindCells(book,previous.cells.map(c=>`${c.sheet}:${c.key}`)):!layoutOnly||!engine.rebindLayout(book);
  if(reset)displayedVersion++;book.revision=revision;if(!allSheets(book).some(s=>s.id===sheetId))sheetId=allSheets(book)[0].id;changed(name,reset,false,'book'in forward?undefined:forward);
}
function syncDraft(value:string,focus=false,literal=false):void {
  if(busy){flash('Wait for the current save or sync to finish.');return;}
  if(!editableReference()||gridReference()?.error){flash('This source is read-only or unavailable. Change its connection or edit the original table.');return;}
  const source=book,version=generation;
  ensureCellTextEdit();
  selectionKind='cells';
  draft=value;
  draftLiteral=literal;
  const formula=root.querySelector<HTMLTextAreaElement>('#formula');if(formula){if(formula.value!==value)formula.value=value;resizeExerciseEditor(formula);}
  const cell=root.querySelector<HTMLElement>(`td[data-r="${selected.r}"][data-c="${selected.c}"]`);
  if(expandedEditor){
    if(expandedEditor.input.value!==value)expandedEditor.input.value=value;
    trackCellTextEditor(expandedEditor.input,expandedEditor.controller.signal);
    if(focus)expandedEditor.input.focus({preventScroll:true});
  }else if(touchInputDevice&&beginTouchEdit(false)){
    if(focus)formula?.focus({preventScroll:true});
  }else if(cell){
    let editor=cell.querySelector<HTMLTextAreaElement>('.cell-inline-editor');
    if(!editor){
      editor=document.createElement('textarea');editor.className='cell-inline-editor';editor.setAttribute('aria-label','Edit selected cell');editor.spellcheck=false;editor.rows=1;
      const s=sheet();editor.inputMode=quantityKeyboardCell(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id)?'decimal':'text';
      if(unitKeyboardCell(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id))editor.setAttribute('autocapitalize','off');
      editor.oninput=()=>syncDraft(editor!.value,false,draftLiteral);editor.onkeydown=editKey;cell.replaceChildren(editor);
    }
    if(editor.value!==value)editor.value=value;
    trackCellTextEditor(editor);
    resizeExerciseEditor(editor);
    if(focus){editor.focus();editor.setSelectionRange(value.length,value.length);}
  }
  renderStatus(busy||book!==source||generation!==version);
}
function editKey(e:KeyboardEvent):void {
  if(e.isComposing||e.keyCode===229)return;
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&['z','y'].includes(e.key.toLowerCase())){
    e.preventDefault();e.stopPropagation();void action(e.key.toLowerCase()==='y'||e.shiftKey?'redo':'undo');return;
  }
  const multiline=exerciseSelected()||(e.target as HTMLElement).classList.contains('multiline-cell-editor');
  if(!multiline&&e.key==='Enter'&&e.shiftKey&&(e.target as HTMLElement).id==='formula'){e.preventDefault();e.stopPropagation();return;}
  if(touchCell&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
    const list=document.querySelector<HTMLElement>('.cell-dropdown [role="listbox"]');
    if(list&&['ArrowUp','ArrowDown'].includes(e.key))dropdownOptionsKey(e,root.querySelector<HTMLTextAreaElement>('#formula')!,list);
    return;
  }
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();draft=undefined;draftLiteral=false;cellTextEdit=undefined;dismissCommittedTextEditor();render();(root.querySelector('#grid-scroll') as HTMLElement).focus();return;}
  if(multiline&&(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey&&!e.altKey||['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))){e.stopPropagation();return;}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){
    e.preventDefault();e.stopPropagation();if(!commitDraft())return;extraSelections=[];navigateSelection(e.key);root.querySelector<HTMLElement>('#grid-scroll')!.focus({preventScroll:true});return;
  }
  if(e.key==='Enter'&&(!multiline&&!e.shiftKey||multiline&&(e.ctrlKey||e.metaKey))||e.key==='Tab'){
    e.preventDefault();e.stopPropagation();
    if(!commitDraft())return;
    if(touchCell){closeCellDropdown?.();hideTouchEditor();}
    if(e.key==='Tab')navigateSelection(e.shiftKey?'ArrowLeft':'ArrowRight');
    (root.querySelector('#grid-scroll') as HTMLElement).focus();
  }
}
function navigateSelection(key:string,extend=false):void{
  if(!navigationRows.length||!navigationColumns.length)return;
  const s=sheet(),display=groupProjection?.display(s.rows[selected.r].id,s.columns[selected.c].id),displayRow=display?s.rows.findIndex(row=>row.id===display.row):selected.r,displayColumn=display?s.columns.findIndex(column=>column.id===display.column):selected.c;
  const row=Math.max(0,navigationRows.indexOf(displayRow)),column=Math.max(0,navigationColumns.indexOf(displayColumn));
  const vertical=key==='ArrowDown'||key==='ArrowUp',items=vertical?navigationRows:navigationColumns;
  const step=key==='ArrowUp'||key==='ArrowLeft'?-1:1,start=vertical?row:column;
  let next:typeof selected|undefined;
  for(let at=start+step;at>=0&&at<items.length;at+=step){
    const slot=vertical?{r:items[at],c:displayColumn}:{r:displayRow,c:items[at]},source=groupProjection?.source(s.rows[slot.r].id,s.columns[slot.c].id);
    if(!source)continue;
    const candidate={r:s.rows.findIndex(row=>row.id===source.row),c:s.columns.findIndex(column=>column.id===source.column)};
    if(inGrid(candidate.r,candidate.c)){next=candidate;break;}
  }
  if(!next)return;
  selected=next;selectionScope=undefined;
  if(!extend||selectionKind!=='cells')anchor={...selected};selectionKind='cells';page=Math.floor(selected.r/60);render();
}
function applyInput(text:string): boolean {
  if(busy){flash('Wait for the current save or sync to finish.');return false;}
  if(!editableReference()||gridReference()?.error){flash('This list is read-only or unavailable. Edit its original source instead.');return false;}
  const previousDraft=draft,literal=draft!==undefined&&draftLiteral,formulaFocused=document.activeElement?.id==='formula';
  let textCommit:CellTextCommit|undefined;
  try{textCommit=captureCellTextCommit(text,literal);}catch(error){flash(error);return false;}
  if(!literal&&text===inputText(current())){
    try{if(textCommit)retainCellTextCommit(textCommit);}catch(error){flash(error);return false;}
    draft=undefined;draftLiteral=false;cellTextEdit=undefined;dismissCommittedTextEditor();render();return true;
  }
  const s=sheet(),row=s.rows[selected.r].id,column=s.columns[selected.c].id,owner=tableAt(book,s.id,row,column);
  const header=allTables(book).find(table=>table.sheet===s.id&&table.header===row&&table.columns.some(field=>field.column===column));
  const write=()=>{
    writeCellInput(s,row,column,text,literal);
    draft=undefined;draftLiteral=false;
  };
  const scoped=!header&&owner&&owner.header!==row&&!book.references?.some(source=>source.kind==='conversions'&&source.table===owner.id);
  let dayInput=false;
  try{dayInput=!referenceId&&isMasterSheet(book,s)&&isMasterDayInput(book,s,row,column);}catch(error){flash(error);return false;}
  const operation:MutationOperation=textCommit?{apply:write,textCommit}:write;
  const ok=scoped&&!dayInput?mutateCell(s,row,column,operation,true):mutate('Edit cell',operation);
  if(ok){cellTextEdit=undefined;dismissCommittedTextEditor();}
  if(!ok&&!awaitingMutationConfirmation){
    syncDraft(previousDraft??text,!formulaFocused,literal);
    if(textCommit)restoreCellTextCommit(textCommit);
    if(formulaFocused)root.querySelector<HTMLTextAreaElement>('#formula')?.focus({preventScroll:true});
  }
  return ok;
}
function writeCellInput(s:Sheet,row:string,column:string,text:string,literal=false):void{
  const selectedRow=s.rows[selected.r]?.id;
  const {dayInput}=applyCellTextOperation(book,{book:book.id,sheet:s.id,row,column,reference:referenceId},text,literal);
  if(dayInput){
    if(selectedRow)selected.r=s.rows.findIndex(item=>item.id===selectedRow);
    anchor={...selected};scrollTarget=selected.r;
  }
}
function commitDraft():boolean{
  if(cookingPanel?.commit()===false)return false;
  if(mealPanel?.prepareToLeave()===false)return false;
  if(colorPicker?.pending&&!colorPicker.commit())return false;
  if(appendDraft){
    const pending=appendDraft;appendDraft=undefined;
    if(tableSelectionMode){
      const source=book.references?.find(source=>source.id===pending.source),table=allTables(book).find(table=>table.id===source?.table),s=sheet();
      if(!table){appendDraft=pending;flash('The dropdown table is unavailable.');return false;}
      let completed=false;
      runTableEdit(table.id,'row',{kind:'insert',boundary:Math.max(s.rows.findIndex(row=>row.id===table.header)+1,...table.rows.map(id=>s.rows.findIndex(row=>row.id===id)+1)),count:1},'Add dropdown option',{finish:ids=>{
        writeGridCell(book,sheet(),ids[0],pending.column,pending.value);appendDraft=undefined;completed=true;
      }});
      if(!completed){appendDraft=pending;renderStatus();return false;}
    }else
    if(!mutate('Add dropdown option',()=>{const source=book.references?.find(s=>s.id===pending.source);if(!source)throw Error('This list no longer exists.');const row=appendReferenceOption(book,source,pending.column,pending.value),s=allSheets(book).find(s=>s.id===allTables(book).find(t=>t.id===source.table)!.sheet)!;selected={r:s.rows.findIndex(r=>r.id===row),c:s.columns.findIndex(c=>c.id===pending.column)};anchor={...selected};selectionKind='cells';})){appendDraft=pending;renderStatus();return false;}
  }
  const ok=draft===undefined||applyInput(draft);
  if(ok)closeExpandedEditor();else expandedEditor?.input.focus({preventScroll:true});
  renderStatus();return ok;
}
function dialog(title:string,html:string,onMount?:(d:HTMLDialogElement)=>void): HTMLDialogElement {
  hideShortcutHint();
  groupManager?.close();
  const previous=document.querySelector('dialog');if(previous?.open)previous.close();previous?.remove();
  const d=document.createElement('dialog');d.className='dialog-surface';d.setAttribute('aria-label',title);d.innerHTML=`<div class="dialog-heading"><h1 class="dialog-title">${esc(title)}</h1><button type="button" class="close" aria-label="Close dialog">${toolbarIcon('close')}</button></div>${html}`;
  const keyboards=mountFieldKeyboards(d,flash);
  document.body.append(d);const close=d.querySelector<HTMLButtonElement>('.close')!;close.setAttribute('aria-keyshortcuts','Escape');close.onclick=()=>d.close();d.onclose=()=>{keyboards.dispose();if(hintButton?.closest('dialog')===d)hideShortcutHint();d.remove();};d.showModal();onMount?.(d);keyboards.refresh();return d;
}
function askText(title:string,value:string,fn:(value:string)=>void):void {
  dialog(title,`<form id="ask-form"><label>Name<input id="answer" required value="${esc(value)}"></label><button class="primary">Apply</button></form>`,d=>{
    const input=d.querySelector<HTMLInputElement>('#answer')!;input.select();
    d.querySelector('form')!.onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;fn(input.value.trim());d.close();};
  });
}
function confirmAction(title:string,detail:string,fn:()=>void):void {
  dialog(title,`<p>${esc(detail)}</p><p>Undo remains available. A downloadable backup is recommended for important data.</p><button class="danger" id="confirm">Confirm</button>`,d=>d.querySelector<HTMLButtonElement>('#confirm')!.onclick=()=>{fn();d.close();});
}
function openEditor():void {
  if(busy||!editableReference()||gridReference()?.error||!inGrid(selected.r,selected.c)){flash('This cell is read-only, busy or unavailable.');return;}
  if(!commitDraft())return;
  hideTouchEditor();
  closeCellDropdown?.();
  const s=sheet(),row=s.rows[selected.r].id,column=s.columns[selected.c].id,input=document.createElement('textarea'),controller=new AbortController();
  input.id='cell-editor';input.rows=9;input.spellcheck=false;input.setAttribute('aria-label','Expanded cell editor');
  input.inputMode=quantityKeyboardCell(book,s.id,row,column)?'decimal':'text';
  if(unitKeyboardCell(book,s.id,row,column))input.setAttribute('autocapitalize','off');
  const editorCell=()=>{const r=s.rows.findIndex(r=>r.id===row),c=s.columns.findIndex(c=>c.id===column);return root.querySelector<HTMLElement>(`td[data-r="${r}"][data-c="${c}"]`);};
  const position=()=>{
    if(expandedEditor?.input!==input)return;
    const cell=editorCell(),rect=cell?.getBoundingClientRect(),grid=root.querySelector<HTMLElement>('#grid-scroll')!.getBoundingClientRect();
    if(!rect||rect.bottom<=grid.top||rect.top>=grid.bottom){commitDraft();return;}
    const viewport=window.visualViewport,left=viewport?.offsetLeft??0,top=viewport?.offsetTop??0,width=viewport?.width??innerWidth,height=viewport?.height??innerHeight;
    const w=Math.min(Math.max(rect.width,520),width-16),h=Math.min(Math.max(rect.height,220),height-16);
    input.style.width=w+'px';input.style.height=h+'px';input.style.left=Math.max(left+8,Math.min(rect.left,left+width-w-8))+'px';input.style.top=Math.max(top+8,Math.min(rect.top,top+height-h-8))+'px';
  };
  expandedEditor={input,controller,position};document.body.append(input);syncDraft(inputText(current()),true);position();
  input.oninput=()=>syncDraft(input.value);
  input.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return;
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&['z','y'].includes(e.key.toLowerCase())){
      e.preventDefault();e.stopPropagation();void action(e.key.toLowerCase()==='y'||e.shiftKey?'redo':'undo');return;
    }
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();draft=undefined;draftLiteral=false;cellTextEdit=undefined;dismissCommittedTextEditor();closeExpandedEditor();render();root.querySelector<HTMLElement>('#grid-scroll')!.focus({preventScroll:true});}
    else if(e.key==='Tab'||e.key==='Enter'&&(e.ctrlKey||e.metaKey)){
      e.preventDefault();e.stopPropagation();if(!commitDraft())return;
      if(e.key==='Tab')navigateSelection(e.shiftKey?'ArrowLeft':'ArrowRight');
      root.querySelector<HTMLElement>('#grid-scroll')!.focus({preventScroll:true});
    }
  };
  document.addEventListener('click',e=>{
    const target=e.target as Node;if(target===input||editorCell()?.contains(target))return;
    if(target instanceof Element&&target.closest('.toolbar [data-action="undo"],.toolbar [data-action="redo"]'))return;
    if(!commitDraft()){e.preventDefault();e.stopImmediatePropagation();}
  },{capture:true,signal:controller.signal});
  document.addEventListener('scroll',e=>{if(e.target!==input)position();},{capture:true,signal:controller.signal});
  window.addEventListener('resize',position,{signal:controller.signal});
  window.visualViewport?.addEventListener('resize',position,{signal:controller.signal});
  window.visualViewport?.addEventListener('scroll',position,{signal:controller.signal});
}
function eachSelected(fn:(s:Sheet,r:number,c:number)=>void):void {
  const s=sheet();for(const b of currentSelections())for(let r=b.r1;r<=b.r2;r++)for(let c=b.c1;c<=b.c2;c++)if(inGrid(r,c))fn(s,r,c);
}
function copyCells(cut=false):boolean {
  if(cut&&calendarPlan&&selectionMode()!=='rows'){flash('Use One page to cut and move partial cell ranges. Whole rows can be moved in Date pages.');return false;}
  if(referenceId&&cut){flash('Move complete option rows with their grab handle. Copy is available for cell contents.');return false;}
  const s=sheet(),kind=selectionMode(),b=clipboardRectangle(cut?'Cut':'Copy');if(!b){copied=undefined;return false;}
  let visible=calendarRows?.filter(i=>i>=b.r1&&i<=b.r2);
  if(calendarRows&&(kind==='cells'||kind==='rows')){
    const first=calendarRows.indexOf(anchor.r),last=calendarRows.indexOf(selected.r);
    if(first<0||last<0){copied=undefined;flash('The copy selection is no longer visible. Select it again.');return false;}
    visible=calendarRows.slice(Math.min(first,last),Math.max(first,last)+1);
  }
  const rows=(visible?visible.map(i=>s.rows[i]):s.rows.filter((_,i)=>i>=b.r1&&i<=b.r2)).filter(row=>!gridReference()||gridReference()!.rows.includes(row.id)),columns=s.columns.filter((c,i)=>i>=b.c1&&i<=b.c2&&(!gridReference()||gridReference()!.columns.includes(c.id)));
  const projected=!selectionScope&&(kind==='rows'||kind==='columns')||!!calendarRows&&kind==='cells';
  const positions=projected?rows.map(row=>columns.map(column=>groupProjection?.source(row.id,column.id,!cut&&kind==='rows'?'row':undefined))):undefined;
  const shifted=positions?.some((row,i)=>row.some((position,j)=>!position||position.row!==rows[i].id||position.column!==columns[j].id));
  if(cut&&shifted){copied=undefined;flash('Sheet axes and displayed table members differ because a table is compacted. Use Table selection to cut its visible records or fields.');return false;}
  const origins=shifted?positions!.map((row,i)=>row.map((position,j)=>position??{row:rows[i].id,column:columns[j].id})):undefined;
  copied={sheet:s.id,r:b.r1,c:b.c1,rows:rows.map(r=>r.id),columns:columns.map(c=>c.id),origins,cells:shifted?positions!.map(row=>row.map(position=>position?clone(getCell(s,position.row,position.column)):{})):rows.map(row=>columns.map(column=>clone(getCell(s,row.id,column.id)))),cut,table:selectionScope,kind};
  render();return true;
}
function pasteCells():void {
  if(calendarPlan&&copied?.cut&&copied.kind!=='rows'){flash('Use One page to move partial cell ranges or whole columns. Whole rows can be moved in Date pages.');return;}
  if(!clipboardRectangle('Paste'))return;
  if(!copied){flash('Copy a cell range first, or paste tab-separated text with Ctrl+V.');return;}
  const source=copied, s=sheet(),from=allSheets(book).find(s=>s.id===source.sheet);
  if(!from){flash('The copied sheet was deleted.');return;}
  if(source.cut){
    if(referenceId&&source.kind==='cells'){flash('Move complete option rows with their grab handle. Copy is available for cell contents.');return;}
    if(source.table&&source.kind!=='cells'){
      const owner=scopedSelectionTable();
      if(owner?.id!==source.table){flash('Move complete table records or fields within the same table. Partial cell cuts cannot split linked records.');return;}
      const axis=source.kind==='rows'?'row':'column';
      runTableEdit(owner.id,axis,{kind:'move',ids:axis==='row'?source.rows:source.columns,boundary:axis==='row'?bounds().r1:bounds().c1},'Cut and move table members');return;
    }
    if(calendarPlan&&source.kind==='rows'){
      if(from.id!==s.id){flash('Move whole rows between date pages of the same sheet.');return;}
      mutate('Cut and move rows',()=>{
        protectMasterRowDates();
        const at=moveRows(book,s,source.rows,bounds().r1);
        copied=undefined;extraSelections=[];anchor={r:at,c:0};selected={r:at+source.rows.length-1,c:s.columns.length-1};selectionKind='rows';scrollTarget=at;
      });return;
    }
    const rows=source.rows.map(id=>from.rows.findIndex(r=>r.id===id)),columns=source.columns.map(id=>from.columns.findIndex(c=>c.id===id));
    if(rows.some((r,i)=>r<0||r!==rows[0]+i)||columns.some((c,i)=>c<0||c!==columns[0]+i)){flash('The cut selection changed shape. Select and cut it again.');return;}
    if(mutate('Cut and move cells',()=>cutCells(book,from,{r1:rows[0],r2:rows.at(-1)!,c1:columns[0],c2:columns.at(-1)!},s,selected.r,selected.c))){copied=undefined;render();}
    return;
  }
  mutate('Paste cells',()=>{
    let positionAt=pastePositions(source),translations=createTranslationContext(book);
    const originAt=(i:number,j:number)=>source.origins?.[i][j]??{row:source.rows[i],column:source.columns[j]};
    const sourceIndex=translations.sheets.get(from.id)!;
    for(const [i,row]of source.cells.entries())for(const [j]of row.entries()){
      const origin=originAt(i,j);
      if(!sourceIndex.rows.has(origin.row)||!sourceIndex.columns.has(origin.column))throw Error('Copied source was deleted. Copy again before pasting.');
    }
    if(source.kind==='rows'&&!source.table){
      const gaps=new Map<string,string[]>();
      for(const gap of tableMembershipGaps(book))if(gap.sheet===s.id&&gap.axis==='row')gaps.set(gap.member,[...gaps.get(gap.member)??[],gap.table]);
      const joining=new Map<string,Set<string>>();
      source.cells.forEach((row,i)=>row.forEach((_,j)=>{
        const position=positionAt(i,j);if(!position)return;
        const origin=originAt(i,j),owner=translations.tableAt(from.id,origin.row,origin.column);
        if(owner&&owner.header!==origin.row&&gaps.get(s.rows[position.r].id)?.includes(owner.id)&&owner.columns.some(field=>field.column===s.columns[position.c].id)){
          let rows=joining.get(owner.id);if(!rows)joining.set(owner.id,rows=new Set());rows.add(s.rows[position.r].id);
        }
      }));
      for(const [id,rows]of joining)addTableRows(book,s,translations.tables.get(id)!,[...rows]);
      if(joining.size){translations=createTranslationContext(book);positionAt=pastePositions(source);}
    }
    const targets=source.cells.flatMap((row,i)=>row.map((_,j)=>{
      const position=positionAt(i,j);
      if(!position)throw Error('Paste exceeds this sheet or list. Add rows or columns first.');
      return{row:s.rows[position.r].id,column:s.columns[position.c].id};
    }));
    const selectedRow=s.rows[selected.r]?.id,createdHeaders=new Set<string>();
    inheritPastedTableGroups(book,s,targets,source.kind==='rows'?'row':source.kind==='columns'?'column':undefined);
    const write=()=>{source.cells.forEach((row,i)=>row.forEach((cell,j)=>{
      const position=positionAt(i,j);
      if(!position)throw Error('Paste exceeds this sheet or list. Add rows or columns first.');
      const row=position.r,column=position.c;
      let target=cell;
      const origin=originAt(i,j);
      if(!translations.tableAt(s.id,s.rows[row].id,s.columns[column].id)&&(target.formula||target.binding||target.recipeSelection||target.value!=null&&target.value!=='')){
        const expanded=expandAdjacentTable(book,s,s.rows[row].id,s.columns[column].id)??expandPastedTableColumn(book,s,s.rows[row].id,s.columns[column].id);
        if(expanded){
          if(expanded.header===s.rows[row].id)createdHeaders.add(key(s.rows[row].id,s.columns[column].id));
          translations=createTranslationContext(book);if(!calendarPlan)positionAt=pastePositions(source);
        }
      }
      target=translateCell(target,book,from.id,origin.row,origin.column,s.rows[row].id,s.columns[column].id,s.id,translations);
      const owner=translations.tableAt(s.id,s.rows[row].id,s.columns[column].id);
      if(owner?.header===s.rows[row].id){
        if(source.kind!=='columns'&&!createdHeaders.has(key(s.rows[row].id,s.columns[column].id)))throw Error('Paste into table headers is disabled. Rename headers explicitly to protect table integrity.');
        if(target.formula||target.binding||target.recipeSelection||typeof target.value!=='string'||!target.value.trim())throw Error('Pasted table headers require plain text names.');
        const field=owner.columns.find(field=>field.column===s.columns[column].id)!;
        renameColumn(book,owner,field.id,uniqueName(owner.columns.filter(other=>other!==field).map(other=>other.name),target.value.trim()));
        target={...target,value:field.name};translations=createTranslationContext(book);
      }
      assignCellInput(book,s,s.rows[row].id,s.columns[column].id,target);
    }));
      if(source.kind==='rows'&&!referenceId&&isMasterSheet(book,s))inheritPastedMasterFoodDates(book,s,[...new Set(targets.map(target=>target.row))]);
    };
    if(!referenceId&&isMasterSheet(book,s)&&targets.some(target=>isMasterDayInput(book,s,target.row,target.column))){
      editMasterDayInputs(book,s,targets,write);
      if(selectedRow)selected.r=s.rows.findIndex(row=>row.id===selectedRow);
      anchor={...selected};scrollTarget=calendarPlan?{row:selected.r,contextRows:0,align:'nearest'}:selected.r;
    }else write();
  });
}
function copiedText(source:NonNullable<typeof copied>):string{
  const s=allSheets(book).find(s=>s.id===source.sheet)!;
  return serializeTsv(source.cells.map((row,i)=>row.map((cell,j)=>{
    const origin=source.origins?.[i][j]??{row:source.rows[i],column:source.columns[j]};
    return cellText(cell,s,s.rows.findIndex(r=>r.id===origin.row),s.columns.findIndex(c=>c.id===origin.column));
  })));
}
function clipboardRectangle(operation:string):SelectionBounds|undefined{
  if(calendarRows&&selectionMode()!=='columns'&&!extraSelections.length){
    const first=calendarRows.indexOf(anchor.r),last=calendarRows.indexOf(selected.r),b=bounds(),ranges=currentSelections();
    if(first>=0&&last>=0&&ranges.every(range=>range.c1===b.c1&&range.c2===b.c2)&&calendarRows.slice(Math.min(first,last),Math.max(first,last)+1).every(row=>ranges.some(range=>row>=range.r1&&row<=range.r2)))return b;
  }
  return requireRectangle(operation);
}
function pastePositions(source?:NonNullable<typeof copied>):(i:number,j:number)=>typeof selected|undefined{
  const s=sheet(),view=gridReference(),owner=scopedSelectionTable(),mode=selectionMode(),start=mode==='cells'?{...selected}:{r:bounds().r1,c:bounds().c1};
  const sheetAxis=!owner&&(mode==='rows'||mode==='columns'||!source?.table&&(source?.kind==='rows'||source?.kind==='columns'));
  const projectionAxis=source?.kind==='rows'||mode==='rows'?'row':undefined;
  if(calendarRows&&mode==='rows'){
    const first=calendarRows.indexOf(anchor.r),last=calendarRows.indexOf(selected.r);
    if(first>=0&&last>=0)start.r=calendarRows[Math.min(first,last)];
  }
  if(calendarRows&&sheetAxis&&mode==='columns')start.r=calendarRows[0]??start.r;
  if(source?.kind==='rows'){
    if(!source.table){const display=mode==='cells'?groupProjection?.display(s.rows[start.r].id,s.columns[start.c].id,'row'):undefined;if(display)start.r=s.rows.findIndex(row=>row.id===display.row);start.c=0;}
    else if(owner)start.c=Math.min(...owner.columns.map(field=>s.columns.findIndex(column=>column.id===field.column)));
  }
  if(source?.kind==='columns'){
    if(!source.table){const display=mode==='cells'?groupProjection?.display(s.rows[start.r].id,s.columns[start.c].id):undefined;if(display)start.c=s.columns.findIndex(column=>column.id===display.column);start.r=calendarRows?.[0]??0;}
    else if(owner)start.r=s.rows.findIndex(row=>row.id===owner.header);
  }
  const rowIndices=new Map(s.rows.map((row,index)=>[row.id,index])),columnIndices=new Map(s.columns.map((column,index)=>[column.id,index]));
  const viewRows=view?new Set(view.rows):undefined,viewColumns=view?new Set(view.columns):undefined,ownerRows=owner?new Set([owner.header,...owner.rows]):undefined,ownerColumns=owner?new Set(owner.columns.map(field=>field.column)):undefined;
  if(calendarRows){
    const origin=groupProjection?.display(s.rows[start.r].id,s.columns[start.c].id,projectionAxis)??{row:s.rows[start.r].id,column:s.columns[start.c].id};
    const visible=calendarRows.map(row=>s.rows[row].id),first=visible.indexOf(origin.row),columnStart=columnIndices.get(origin.column);
    if(first<0||columnStart===undefined)throw Error('The paste destination is no longer visible. Select it again.');
    const position=(row:string,column:string)=>groupProjection?groupProjection.source(row,column,projectionAxis):{row,column};
    const rows=visible.slice(first).filter(row=>{
      const source=position(row,origin.column);
      return(!viewRows&&!ownerRows)||!!source&&(!viewRows||viewRows.has(source.row))&&(!ownerRows||ownerRows.has(source.row));
    });
    const columns=s.columns.slice(columnStart).map(column=>column.id).filter(column=>{
      const source=position(origin.row,column);
      return(!viewColumns&&!ownerColumns)||!!source&&(!viewColumns||viewColumns.has(source.column))&&(!ownerColumns||ownerColumns.has(source.column));
    });
    // Keep source identities stable while adjacent-table expansion inserts rows.
    const index=(items:readonly{id:string}[],indices:Map<string,number>,id:string)=>{
      const known=indices.get(id);return known!==undefined&&items[known]?.id===id?known:items.findIndex(item=>item.id===id);
    };
    return(i,j)=>{
      if(rows[i]===undefined||columns[j]===undefined)return;
      const target=position(rows[i],columns[j]);
      if(!target)throw Error('This displayed table slot is empty because members are hidden. Show or expand them before pasting here.');
      if(ownerRows&&!ownerRows.has(target.row)||ownerColumns&&!ownerColumns.has(target.column))return;
      const r=index(s.rows,rowIndices,target.row),c=index(s.columns,columnIndices,target.column);
      return r<0||c<0?undefined:{r,c};
    };
  }
  const rows=s.rows.map((_,r)=>r).filter(r=>r>=start.r&&(!viewRows||viewRows.has(s.rows[r].id))&&(!ownerRows||ownerRows.has(s.rows[r].id))),cols=s.columns.map((_,c)=>c).filter(c=>c>=start.c&&(!viewColumns||viewColumns.has(s.columns[c].id))&&(!ownerColumns||ownerColumns.has(s.columns[c].id)));
  return(i,j)=>{
    if(rows[i]===undefined||cols[j]===undefined)return;
    if(sheetAxis){
      const position=groupProjection?.source(s.rows[rows[i]].id,s.columns[cols[j]].id,projectionAxis);
      if(!position)throw Error('This displayed table slot is empty because members are hidden. Show or expand them before pasting here.');
      return{r:rowIndices.get(position.row)!,c:columnIndices.get(position.column)!};
    }
    return{r:rows[i],c:cols[j]};
  };
}
async function action(name:string):Promise<void> {
  if(busy){flash('Wait for the current save or sync to finish.');return;}
  let bridged=false;
  if(name==='undo'||name==='redo'){
    if(mealPanel&&!mealPanel.prepareHistory())return;
    if(activeCellTextEdit()?.groups.composing){flash('Finish the active text composition before using Undo or Redo.');return;}
    if(colorPicker?.pending&&!colorPicker.commit())return;
    if(mealPanel?.tableMode&&!mealPanel.commit())return;
    const local=restoreCellTextHistory(name);if(local==='handled')return;bridged=local==='bridged';
    const saved=!!cellTextEdit?.committed&&cellTextEdit.target===cellTextTarget()&&draft===cellTextEdit.committed.value&&draftLiteral===cellTextEdit.committed.literal;
    if((bridged||draft===undefined||saved)&&restoreCommittedTextHistory(name))return;
    if(saved){draft=undefined;draftLiteral=false;cellTextEdit=undefined;}
  }
  if(!commitDraft())return;
  if((name==='undo'||name==='redo')&&restoreCommittedTextHistory(name))return;
  if(calendarPlan&&name==='fill'){flash('Use One page for fill across rows.');return;}
  if(['fill','tables','dropdown-source','block'].includes(name)){
    if(name==='dropdown-source'&&extraSelections.some(area=>area.table!==selectionScope)){flash('Assign DDs in one table or sheet scope at a time. Mixed-scope selections remain separate.');return;}
    const b=requireRectangle(name==='dropdown-source'?'Assign dropdown':name);if(!b)return;
    if(extraSelections.length){extraSelections=[];anchor={r:b.r1,c:b.c1};selected={r:b.r2,c:b.c2};}
  }
  if(['select-all','range','top','bottom','next','prev','undo','redo'].includes(name)){extraSelections=[];if(!['range','undo','redo'].includes(name))selectionScope=undefined;}
  if(referenceId&&!editableReference()&&!['back-workbook','reference-settings','references','new-reference','copy','save','file','find','hypothetical-settings','undo','redo','range','top','bottom','next','prev','dropdown-source','table-selection'].includes(name)){flash('This is a read-only live list. Edit its source table or change its connection.');return;}
  switch(name) {
    case 'ingredient-links':{
      try{
        const context=ingredientRelationshipContext(book);
        if(referenceId||sheetId!==context.sheet.id)throw Error('Select ingredient rows in Meals.');
        const ranges=currentSelections(),rows=sheet().rows.filter((_,index)=>ranges.some(range=>index>=range.r1&&index<=range.r2)).map(row=>row.id);
        const first=sheet().rows[anchor.r]?.id,ordered=first&&rows.includes(first)?[first,...rows.filter(row=>row!==first)]:rows;
        openIngredientLinks({current:()=>book,dialog,change:(label,operation)=>mutate(label,operation)},ordered);
      }catch(failure){flash(failure);}
      break;
    }
    case 'meal-ingredient':{
      try{
        const meal=selectedMealIngredient(book,sheetId,sheet().rows[selected.r].id);
        if(!meal)throw Error('Select a named meal first.');
        openMealIngredient({current:()=>book,dialog,change:(label,operation)=>mutate(label,operation),seeIngredient:row=>{
          const context=ingredientRelationshipContext(book);
          navigateIngredientRelationship(context.source.id,row,context.origin.get('food'));
        }},meal);
      }catch(failure){flash(failure);}
      break;
    }
    case 'cooking-mode':openCooking();break;
    case 'meal-log':openMealLog();break;
    case 'meal-draft':openMealLog('draft');break;
    case 'ingredients-table':openMealLog('table');break;
    case 'get-nutrition':openNutritionWorkflow();break;
    case 'nutrition-convert':openNutritionWorkflow('converter');break;
    case 'table-selection':
      tableSelectionMode=!tableSelectionMode;
      selectionScope=undefined;extendHeaderSelection=false;extraSelections=[];selectionKind='cells';anchor={...selected};movingRows=movingColumns=undefined;clearMovePreview();
      render();break;
    case 'save': await manualSave();break;
    case 'undo':case 'redo': {
      const from=name==='undo'?undo:redo,to=name==='undo'?redo:undo,previous=from.at(-1);
      if(previous){
        const revision=book.revision,before=book,layoutOnly=layoutHistory(previous);let forward:History;
        try{const applied=applyUndo(book,previous);if('cells'in previous)validateCellChanges(applied.book,previous.cells);else if(layoutOnly)validateBookMetadata(applied.book);else validateBook(applied.book);book=applied.book;forward=clone(previous);from.pop();to.push(applied.inverse);
          const clipboard=clipboardHistory.get(previous);if(clipboard&&copied===clipboard.current){copied=clipboard.restore;clipboardHistory.set(applied.inverse,{current:clipboard.restore,restore:clipboard.current});}
        }catch(error){flash(error);return;}
        dismissCommittedTextEditor();finishUndoTransition(name,before,previous,forward,revision);
        if(!bridged||!restoreCurrentCommittedCellEditor())render();
      }else if(bridged)restoreCurrentCommittedCellEditor();
      break;
    }
    case 'bold':case 'italic':case 'underline':case 'strikethrough':case 'wrap':{
      let enabled=true;eachSelected((s,r,c)=>{if(!(name==='wrap'?cellWrapReader(s.rows[r].id,s.columns[c].id):getCell(s,s.rows[r].id,s.columns[c].id).format?.[name]))enabled=false;});
      mutate(`Toggle ${name}`,()=>{
      eachSelected((s,r,c)=>{
        const cell=clone(getCell(s,s.rows[r].id,s.columns[c].id));cell.format={...cell.format,[name]:!enabled};s.cells[key(s.rows[r].id,s.columns[c].id)]=cell;
      });
      if(name==='wrap'&&selectionMode()==='columns'){
        const s=sheet(),table=scopedSelectionTable(),columns=new Set(selectedAxisIndices('column').map(c=>s.columns[c].id));
        if(table){for(const field of table.columns)if(columns.has(field.column))field.wrap=!enabled;}
        else{
          for(const column of s.columns)if(columns.has(column.id))column.wrap=!enabled;
          for(const owner of allTables(book).filter(t=>t.sheet===s.id))for(const field of owner.columns)if(columns.has(field.column))field.wrap=!enabled;
        }
      }
      });break;
    }
    case 'text-color':openColorPalette('color');break;
    case 'background-color':openColorPalette('background');break;
    case 'decrease-decimals':case 'increase-decimals':adjustDecimals(name==='increase-decimals'?1:-1);break;
    case 'format':openFormat();break;
    case 'editor':openEditor();break;
    case 'copy':copyCells();break;
    case 'cut':copyCells(true);break;
    case 'paste':pasteCells();break;
    case 'fill':mutate('Fill down',()=>{
      const s=sheet(),b=currentSelections()[0];if(!b)throw Error('Select cells inside this table first.');
      const translations=createTranslationContext(book);
      const rows=s.rows.map((_,i)=>i).filter(r=>r>=b.r1&&r<=b.r2&&inGrid(r,selected.c)),columns=s.columns.map((_,i)=>i).filter(c=>c>=b.c1&&c<=b.c2&&(!gridReference()||gridReference()!.columns.includes(s.columns[c].id)));
      for(const c of columns)for(const r of rows.slice(1)){
        if(allTables(book).some(t=>t.sheet===s.id&&t.header===s.rows[r].id&&t.columns.some(x=>x.column===s.columns[c].id)))throw Error('Fill cannot overwrite table headers. Rename headers explicitly.');
        const cell=translateCell(getCell(s,s.rows[rows[0]].id,s.columns[c].id),book,s.id,s.rows[rows[0]].id,s.columns[c].id,s.rows[r].id,s.columns[c].id,s.id,translations);
        if(!cell.formula&&typeof cell.value==='string'&&/\d+$/.test(cell.value))cell.value=cell.value.replace(/\d+$/,n=>String(Number(n)+rows.indexOf(r)));
        assignCellInput(book,s,s.rows[r].id,s.columns[c].id,cell);
      }
    });break;
    case 'pin':{
      const indices=new Set(selectedAxisIndices('column')),unpin=sheet().columns.some(column=>column.pinned);
      mutate('Toggle pinned columns',()=>{
        for(const [index,column]of sheet().columns.entries()){
          if(unpin)delete column.pinned;
          else if(indices.has(index))column.pinned=true;
        }
      });
      break;
    }
    case 'toolbar-layout':arrangingToolbar=!arrangingToolbar;if(!arrangingToolbar){toolbarSelection.ids.clear();toolbarSelection.anchor=undefined;}render();root.querySelector<HTMLElement>('[data-action="toolbar-layout"]')?.focus({preventScroll:true});break;
    case 'select-all':{
      const owner=tableSelectionMode?tableAt(book,sheetId,sheet().rows[selected.r].id,sheet().columns[selected.c].id):undefined;
      const range=owner?tableHeaderBounds(sheet(),owner,'column',sheet().columns.findIndex(c=>c.id===owner.columns.at(-1)!.column),sheet().columns.findIndex(c=>c.id===owner.columns[0].column)):{r1:0,c1:0,r2:sheet().rows.length-1,c2:sheet().columns.length-1};
      anchor={r:range.r1,c:range.c1};selected={r:range.r2,c:range.c2};selectionKind='cells';scrollTarget=range.r1;render();break;
    }
    case 'range':{const b=bounds();askText('Select a range (for example A2:C6)',`${letters(b.c1)}${b.r1+1}:${letters(b.c2)}${b.r2+1}`,text=>{
      const m=text.toUpperCase().match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/);if(!m){flash('Use a range such as A2:C6.');return;}
      const a={r:Number(m[2])-1,c:columnIndex(m[1])},z={r:Number(m[4]??m[2])-1,c:columnIndex(m[3]??m[1])};
      if([a,z].some(p=>p.r<0||p.r>=sheet().rows.length||p.c<0||p.c>=sheet().columns.length)){flash('Range is outside this sheet.');return;}
      anchor=a;selected=z;selectionKind='cells';scrollTarget=Math.min(a.r,z.r);page=Math.floor(Math.min(a.r,z.r)/60);render();
    });const d=document.querySelector<HTMLDialogElement>('dialog')!,button=document.createElement('button');button.textContent='Drag to select cells';button.type='button';button.onclick=()=>{d.close();selectionScope=undefined;touchSelection=true;render();};d.append(button);
    if(selectionKind==='rows'||selectionKind==='columns'){const extend=document.createElement('button');extend.type='button';extend.textContent=`Extend ${selectionKind==='rows'?'row':'column'} selection on next header tap`;extend.onclick=()=>{extendHeaderSelection=true;d.close();};d.append(extend);}
    break;}
    case 'page-mode':openPageSettings();break;
    case 'unassigned-date-rows':goDatePage(calendarPlan?.pages.length??0);break;
    case 'newest-date-page':goDatePage(0);break;
    case 'date-range':openDatePagePicker();break;
    case 'top':page=0;selected.r=calendarRows?.[0]??0;scrollTarget=selected.r;anchor={...selected};selectionKind='cells';extraSelections=[];render();break;
    case 'bottom':{
      if(!referenceId&&isMasterSheet(book,sheet())){masterBottomPending=true;render();break;}
      if(calendarRows){selected.r=calendarRows.at(-1)??0;scrollTarget={row:selected.r,contextRows:0,align:'bottom'};anchor={...selected};selectionKind='cells';extraSelections=[];render();break;}
      const s=sheet(),used=new Set(Object.entries(s.cells).filter(([,c])=>(c.value!=null&&(typeof c.value!=='string'||!!c.value.trim()))||c.binding||c.note).map(([k])=>k.split(':')[0]));
      selected.r=0;for(let i=s.rows.length-1;i>=0;i--)if(used.has(s.rows[i].id)){selected.r=i;break;}page=Math.floor(selected.r/60);scrollTarget={row:selected.r,contextRows:0,align:'bottom'};anchor={...selected};selectionKind='cells';render();break;
    }
    case 'prev':if(calendarPlan){goDatePage(datePage===calendarPlan.pages.length?0:datePage-1);break;}scrollTarget=Math.max(0,page*60-60);render();break;
    case 'next':if(calendarPlan){goDatePage(datePage+1);break;}scrollTarget=Math.min(sheet().rows.length-1,(page+1)*60);render();break;
    case 'new-sheet':askText('New sheet','Untitled',name=>mutate('Add sheet',()=>{const s=blankSheet(uniqueName(allSheets(book).map(s=>s.name),name));book.sheets.push(s);sheetId=s.id;selected={r:0,c:0};anchor={...selected};selectionKind='cells';page=0;}));break;
    case 'structure':openStructure();break;
    case 'duplicate-rows':duplicateSelectedRows();break;
    case 'tables':openTables();break;
    case 'move-to-top':moveSelectionToEdge('top');break;
    case 'move-to-bottom':moveSelectionToEdge('bottom');break;
    case 'new-day':case 'new-hypothetical-day':{
      if(!isMasterSheet(book,sheet())||referenceId)break;
      const s=sheet();
      mutate(name==='new-day'?'Create real day':'Create hypothetical day',()=>{
        const result=createMasterDayWithFoods(book,s,name==='new-hypothetical-day',tableSelectionMode),context=masterLogging(book,s);
        if(name==='new-hypothetical-day')showHypothetical=true;
        selected={r:s.rows.findIndex(row=>row.id===result.row),c:s.columns.findIndex(column=>column.id===context.label.column)};anchor={...selected};selectionKind='cells';extraSelections=[];scrollTarget={row:selected.r,contextRows:0,align:'nearest'};
      });break;
    }
    case 'add-food':{
      if(!isMasterSheet(book,sheet())||referenceId)break;
      if(mealPanel&&sheetId===mealSheet&&!referenceId){addMealFood();break;}
      const s=sheet();
      if(mutate('Add food',()=>{
        const row=addMasterFood(book,s,s.rows[selected.r]?.id),field=masterLogging(book,s).food!;
        selected={r:s.rows.findIndex(item=>item.id===row),c:s.columns.findIndex(column=>column.id===field.column)};anchor={...selected};selectionKind='cells';extraSelections=[];scrollTarget={row:selected.r,contextRows:0,align:'nearest'};
      }))root.querySelector<HTMLTextAreaElement>('#formula')?.focus({preventScroll:true});
      break;
    }
    case 'date-settings':openDaySettings();break;
    case 'convert-table':convertSelectionToTable();break;
    case 'references':if(referenceId)backToWorkbook();else openReferences();break;
    case 'back-workbook':backToWorkbook();break;
    case 'new-reference':newReference(referenceHost());break;
    case 'reference-settings':if(activeReference()){const targets=selectedReferenceTabs();referenceSettings(referenceHost(),activeReference()!,targets.length?targets:undefined);}break;
    case 'sheet-settings':openSheetTabSettings();break;
    case 'dropdown-source':openDropdownAssignment();break;
    case 'archive-options':{
      const source=activeReference();if(!source)break;
      mutate('Archive options',()=>{const ids=selectedReferenceRows(),show=ids.every(id=>source.archivedRows.includes(id));source.archivedRows=show?source.archivedRows.filter(id=>!ids.includes(id)):[...new Set([...source.archivedRows,...ids])];});break;
    }
    case 'groups':openGroups();break;
    case 'summary-group':toggleSelectedGroup('summary');break;
    case 'add-summary-group':groupSelected(false);break;
    case 'plain-group':toggleSelectedGroup('range');break;
    case 'add-to-group':{
      const mode=selectionMode();
      if(mode!=='rows'&&mode!=='columns'){flash('Select row or column headers first.');break;}
      if(extraSelections.some(area=>area.table!==selectionScope)){flash('Add to one table or sheet scope at a time.');break;}
      const s=sheet(),axis=mode==='rows'?'row':'column',items=axis==='row'?s.rows:s.columns,ids=selectedAxisIndices(axis).map(i=>items[i].id);
      if(canDetachFromGroup(s,axis,ids,selectionScope)){mutate('Detach from group',()=>detachFromGroups(book,s,axis,ids,selectionScope));break;}
      const order=(axis==='row'?navigationRows:navigationColumns).map(i=>selectionScope?groupProjection?.axis(selectionScope,axis,items[i].id):items[i].id).filter((id):id is string=>id!==undefined),selectedIds=new Set(ids),first=order.findIndex(id=>selectedIds.has(id));
      const previous=first>0?order[first-1]:undefined;
      if(first<=0){flash(`There is no group immediately ${axis==='row'?'above':'to the left of'} the selection.`);break;}
      mutate('Join group',()=>{joinPrecedingGroups(book,s,axis,ids,selectionScope,previous);validateGridColumnLayout?.();});break;
    }
    case 'hypothetical-settings':{
      openHypotheticalSettings({style:getHypotheticalStyle(book),dialog,save:async style=>{
        if(!mutateMetadata('Save hypothetical treatments',()=>{book.hypotheticalStyle=style;},[['hypotheticalStyle']]))throw Error(error||'Treatment settings could not be applied.');
        const g=generation;await flush('Save hypothetical treatments');
        if(savedGeneration<g)throw Error(error||'Treatment settings are not saved. Retry or download a backup.');
      }});break;
    }
    case 'hypothetical':case 'clear-hypothetical':{
      const selection=hypotheticalSelection();
      if(!selection){flash('Select rows or columns in one sheet or table scope to change their hypo tag.');break;}
      changeHypotheticalTags(selection.axis,selection.ids,name==='hypothetical'&&selection.tagged!==selection.ids.length,selection.table);
      break;
    }
    case 'hypothetical-visibility':showHypothetical=!showHypothetical;render({preserveViewport:true});break;
    case 'ungroup-plain':{
      const owner=scopedSelectionTable(),local=tableSelectionMode||!!owner;
      if(!(local?sheet().groups.some(g=>g.table===owner?.id&&g.kind!=='summary'):allSheets(book).some(s=>s.groups.some(g=>g.kind!=='summary')))){flash('There are no plain groups in this scope.');break;}
      try{
        busy=true;status='Creating recovery checkpoint...';renderStatus();
        await flush();await store.checkpoint('Before ungrouping all plain groups',book);
        busy=false;
        if(mutateMetadata('Ungroup all plain groups',()=>{if(local)sheet().groups=sheet().groups.filter(g=>g.table!==owner?.id||g.kind==='summary');else ungroupPlainGroups(book);},(local?[sheet()]:allSheets(book)).map(s=>[...sheetPath(s),'groups'])))await flush('Ungroup all plain groups');
      }catch(e){status='Group changes not applied; recovery checkpoint failed';flash(e);}
      finally{busy=false;renderStatus();}
      break;
    }
    case 'block':openBlock();break;
    case 'find':openFind();break;
    case 'delete-selection':deleteSelection(true);break;
    case 'file':openFile();break;
    case 'safety':openSafety();break;
    case 'report':dialog('Import compatibility',`<p>Original Excel remains authoritative. Recalculated results have not been comprehensively compared with Excel.</p><pre>${esc(JSON.stringify(book.importReport,null,2))}</pre>`);break;
  }
}
function paintHypotheticalOverrides():void{
  const preview=hypotheticalOverridePreview,s=sheet();
  root.querySelectorAll<HTMLElement>('td[data-r],th[data-row-select],th[data-col]').forEach(el=>{
    const index=preview?.axis==='row'?el.dataset.r??el.dataset.rowSelect:el.dataset.c??el.dataset.col;
    const item=index===undefined?undefined:(preview?.axis==='row'?s.rows:s.columns)[Number(index)];
    const row=s.rows[Number(el.dataset.r)],column=s.columns[Number(el.dataset.c)];
    el.classList.toggle('hypothetical-override-preview',!!preview&&preview.sheet===s.id&&!!item&&preview.ids.has(item.id)&&(!preview.table||!!row&&!!column&&groupContainsCell(book,s,preview,row.id,column.id)));
  });
}
function changeHypotheticalTags(axis:Group['axis'],ids:string[],enabled:boolean,tableId?:string):void{
  const s=sheet(),table=allTables(book).find(t=>t.id===tableId&&t.sheet===s.id),items=axis==='row'?s.rows:s.columns,descendants=hypotheticalTagDescendants(s,axis,ids,tableId);
  const flag=(item:typeof items[number])=>tableId?item.hypotheticalTables?.[tableId]:item.hypothetical;
  const overrides=items.filter(item=>descendants.has(item.id)&&flag(item)!==undefined);
  const expectedGeneration=generation,label=enabled?'Mark hypo':'Remove hypo tag';
  const apply=(overwrite:boolean)=>mutateMetadata(label,()=>{
    if(sheet().id!==s.id||generation!==expectedGeneration)throw Error('The workbook changed. Select the summary again before changing its tags.');
    if(tableId&&!table)throw Error('The selected table no longer exists.');
    setHypotheticalTag(sheet(),axis,ids,enabled,overwrite,tableId);
  },items.flatMap((item,i)=>ids.includes(item.id)||descendants.has(item.id)?[[...sheetPath(s),axis==='row'?'rows':'columns',i,tableId?'hypotheticalTables':'hypothetical']]:[]));
  if(!overrides.length){apply(false);return;}
  if(hypotheticalOverrideSkips>0){if(apply(true))hypotheticalOverrideSkips--;return;}
  const preview={sheet:s.id,axis,ids:new Set(overrides.map(item=>item.id)),table:tableId},style=getHypotheticalStyle(book);
  const overrideIndexes=items.flatMap((item,index)=>preview.ids.has(item.id)?[index]:[]);
  const rows=(axis==='row'?overrideIndexes:s.rows.map((_,index)=>index)).filter(r=>!table||s.rows[r].id===table.header||table.rows.includes(s.rows[r].id));
  const columns=(axis==='column'?overrideIndexes:s.columns.map((_,index)=>index)).filter(c=>!table||table.columns.some(field=>field.column===s.columns[c].id));
  const headers=columns.map(c=>{
    const column=s.columns[c],table=tableAt(book,s.id,s.rows[rows[0]].id,column.id);
    const label=table?.columns.find(field=>field.column===column.id)?.name??column.label;
    const heading=label===letters(c)?label:`${letters(c)} - ${label}`;
    return `<th scope="col">${esc(heading)}</th>`;
  }).join('');
  const contents=rows.map(r=>`<tr><th scope="row">${r+1}</th>${columns.map(c=>{
    const cell=getCell(s,s.rows[r].id,s.columns[c].id),value=cellText(cell,s,r,c);
    const treatment=flag(axis==='row'?s.rows[r]:s.columns[c])?style[axis==='row'?'rows':'columns']:undefined;
    const tagged=treatment&&(axis==='row'?c===columns[0]:r===rows[0]);
    const badge=tagged&&treatment.badge?`<span class="hypothetical-badge" style="${hypotheticalBadgeCss(treatment)}" role="img" aria-label="${esc(style.label)}">${toolbarIcon('hypothetical-badge')}</span>`:'';
    const header=allTables(book).some(t=>t.sheet===s.id&&t.header===s.rows[r].id&&t.columns.some(field=>field.column===s.columns[c].id));
    const classes=`${treatment?`hypothetical-cell ${treatment.fillOpacity>0?'has-hyp-fill ':''}${treatment.textColor?'custom-hyp-text ':''}`:''}${header?'table-header ':''}${cell.formula?'calculated ':''}${cellDisplayError(engine,book,s.id,s.rows[r].id,s.columns[c].id,cell)?'cell-error ':''}`;
    const format=`${cell.format?.background?`background-color:${esc(cell.format.background)};`:''}${cell.format?.color?`color:${esc(cell.format.color)};`:''}${cell.format?.bold?'font-weight:700;':''}${cell.format?.italic?'font-style:italic;':''}${cell.format?.underline||cell.format?.strikethrough?`text-decoration:${[cell.format?.underline?'underline':'',cell.format?.strikethrough?'line-through':''].filter(Boolean).join(' ')};`:''}`;
    return `<td class="${classes}" style="${treatment?hypotheticalCss(treatment):''}${format}">${badge}<span class="cell-value"${treatment?` style="${hypotheticalTextCss(treatment)}"`:''}>${esc(value)}</span></td>`;
  }).join('')}</tr>`).join('');
  const details=`<div class="hypothetical-override-contents"><table class="grid spreadsheet-grid hypothetical-override-grid" aria-label="Manual tag overrides"><colgroup><col style="width:48px">${columns.map(c=>`<col style="width:${s.columns[c].width??145}px">`).join('')}</colgroup><thead><tr><th scope="col">Row</th>${headers}</tr></thead><tbody>${contents}</tbody></table></div>`;
  const d=dialog('Overwrite manual tagging?',`${details}<div class="hypothetical-override-skip"><label class="inline" title="Overwrite without asking for the next selected number of confirmations in this session."><input type="checkbox" id="skip-hypothetical">Don't show again for</label><input type="number" id="skip-hypothetical-count" aria-label="Number of times to skip" min="1" step="1" max="${Number.MAX_SAFE_INTEGER}" value="1" inputmode="numeric" disabled><span>times</span></div><div class="button-row"><button class="primary" id="inherit-hypothetical">Overwrite</button><button id="cancel-hypothetical">Cancel</button></div>`);
  d.classList.add('hypothetical-override-dialog');
  const clear=()=>{if(hypotheticalOverridePreview===preview){hypotheticalOverridePreview=undefined;paintHypotheticalOverrides();}};
  hypotheticalOverridePreview=preview;paintHypotheticalOverrides();d.addEventListener('close',clear,{once:true});
  const skip=d.querySelector<HTMLInputElement>('#skip-hypothetical')!,count=d.querySelector<HTMLInputElement>('#skip-hypothetical-count')!;
  skip.onchange=()=>{count.disabled=!skip.checked;if(skip.checked)count.focus({preventScroll:true});};
  count.oninput=()=>count.setCustomValidity('');
  d.querySelector<HTMLButtonElement>('#inherit-hypothetical')!.onclick=()=>{
    const next=skip.checked?count.valueAsNumber:0;
    if(skip.checked){
      if(!Number.isSafeInteger(next)||next<1)count.setCustomValidity('Enter a positive whole number of times.');
      if(!count.reportValidity())return;
    }
    clear();d.close();if(apply(true))hypotheticalOverrideSkips=next;
  };
  d.querySelector<HTMLButtonElement>('#cancel-hypothetical')!.onclick=()=>d.close();
}
function adjustDecimals(direction:-1|1):void{
  let minimum=0;
  const updated=mutate(direction>0?'Increase decimal places':'Decrease decimal places',()=>{
    let count=0;
    eachSelected((s,r,c)=>{
      const row=s.rows[r].id,column=s.columns[c].id,previous=getCell(s,row,column),value=scalar(engine.cell(s.id,row,column));
      if(typeof value!=='number'||!Number.isFinite(value)||isDateFormat(previous.format?.number)||previous.format?.number==='fraction')return;
      const precision=(previous.format?.decimals??displayedDecimals(cellText(previous,s,r,c).replace(/%$/,'')))+direction;
      if(direction===-1&&precision===-1){minimum++;return;}
      if(!validDecimals(precision))throw Error('Decimals must be a whole number from 0 to 100. No selected cell was changed.');
      const cell=clone(previous);cell.format={...cell.format,decimals:precision,excelNumberFormat:undefined};s.cells[key(row,column)]=cell;count++;
    });
    if(!count)throw Error(minimum?'Selected numbers already show zero decimal places.':'Select numeric cells, rows or columns to change decimal places. Dates, fractions and text are preserved.');
  });
  if(updated&&minimum)flash(`Decimal places changed. ${minimum} selected number${minimum===1?' was':'s were'} already at zero places and left unchanged.`);
}
function openFormat():void {
  const s=sheet(),owner=scopedSelectionTable()??tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id)??tableAt(book,s.id,s.rows[anchor.r].id,s.columns[anchor.c].id);
  const initial=current().format,color=initial?.color??'#193c34',background=initial?.background??'#ffffff';
  const precision=initial?.decimals??(initial?.number==='percent'?2:nutritionCellDecimals(book,s,s.rows[selected.r].id,s.columns[selected.c].id))??2;
  dialog('Cell formatting',`<form><label>Number display<select id="number-format"><option value="">General</option><option value="percent">Percent</option><option value="fraction">Fraction quantity</option><option value="date-compact">Date: m/d; previous years yy/m/d</option><option value="date-weekday">Date: ddd, m/d; previous years ddd, yy/m/d</option></select></label><label>Decimals<input type="number" id="number-decimals" min="0" max="100" step="1" required value="${precision}"><small>Whole numbers from 0 to 100; applies to numeric and percent displays.</small></label>${owner?`<label id="date-condition-label" hidden>Date rows<select id="date-format-condition"><option value="">Every selected row</option>${owner.columns.map(field=>`<option value="${field.id}">Only when ${esc(field.name)} is filled</option>`).join('')}</select></label>`:''}<label>Text color<input type="color" id="text-color" value="${color}"></label><label>Background<input type="color" id="bg-color" value="${background}"></label><button class="primary">Apply to selection</button></form>`,d=>{
    if(touchInputDevice&&selectionKind==='cells'&&!extraSelections.length&&anchor.r===selected.r&&anchor.c===selected.c&&root.querySelector('#restore-calculation')){
      const restore=document.createElement('button');restore.type='button';restore.textContent='Restore calculation';
      restore.onclick=()=>{d.close();restoreSelectedCalculation();};d.append(restore);
    }
    const number=d.querySelector<HTMLSelectElement>('#number-format')!,decimals=d.querySelector<HTMLInputElement>('#number-decimals')!,condition=d.querySelector<HTMLSelectElement>('#date-format-condition');
    decimals.oninput=()=>decimals.setCustomValidity('');
    number.value=initial?.number==='date'?'date-compact':initial?.number==='decimal'?'':initial?.number??'';
    const when=initial?.dateWhen;
    if(condition&&when&&when.table===owner?.id)condition.value=when.column;
    const refresh=()=>{const label=d.querySelector<HTMLElement>('#date-condition-label');if(label)label.hidden=!isDateFormat(number.value);decimals.disabled=isDateFormat(number.value)||number.value==='fraction';};
    number.onchange=refresh;refresh();
    d.querySelector('form')!.onsubmit=e=>{
      e.preventDefault();
      const precision=decimals.disabled?undefined:decimals.valueAsNumber;
      if(precision!==undefined&&!validDecimals(precision)){decimals.setCustomValidity('Decimals must be a whole number from 0 to 100.');decimals.reportValidity();return;}
      decimals.setCustomValidity('');
      const field=isDateFormat(number.value)?condition?.value:undefined;
      if(field&&!owner?.columns.some(column=>column.id===field)){flash('The date condition field is no longer available.');return;}
      if(mutate('Format cells',()=>eachSelected((s,r,c)=>{
        const row=s.rows[r].id,column=s.columns[c].id;
        if(field&&(!owner!.rows.includes(row)||!owner!.columns.some(f=>f.column===column)))return;
        const cell=clone(getCell(s,row,column)),chosenColor=d.querySelector<HTMLInputElement>('#text-color')!.value,chosenBackground=d.querySelector<HTMLInputElement>('#bg-color')!.value;
        cell.format={...cell.format,excelNumberFormat:undefined,number:number.value,decimals:precision,dateWhen:field?{table:owner!.id,column:field}:undefined};
        if(chosenColor.toLowerCase()!==color.toLowerCase())cell.format.color=chosenColor;
        if(chosenBackground.toLowerCase()!==background.toLowerCase())cell.format.background=chosenBackground;
        s.cells[key(row,column)]=cell;
      })))d.close();
    };
  });
}
function openColorPalette(property:'color'|'background'):void{
  if(busy||!editableReference()){flash('Wait for saving to finish or select an editable cell.');return;}
  if(!commitDraft()||colorPicker&&!colorPicker.close())return;
  const colors=['#ffffff','#000000','#e7e6e6','#44546a','#4472c4','#ed7d31','#a5a5a5','#ffc000','#5b9bd5','#70ad47','#f2f2f2','#7f7f7f','#d0cece','#d6dce4','#d9e2f3','#fbe5d6','#ededed','#fff2cc','#ddebf7','#e2efda','#c00000','#ff0000','#ffc000','#ffff00','#92d050','#00b050','#00b0f0','#0070c0','#002060','#7030a0'];
  const targets:{sheet:string;row:string;column:string}[]=[];eachSelected((s,r,c)=>targets.push({sheet:s.id,row:s.rows[r].id,column:s.columns[c].id}));
  const d=document.createElement('dialog'),controller=new AbortController();d.className='dialog-surface popover color-picker';
  d.innerHTML=`<div class="dialog-heading"><h2></h2><button type="button" class="close" aria-label="Close color picker" data-shortcut-label="Close color picker" data-shortcut-keys="Esc" aria-keyshortcuts="Escape">${toolbarIcon('close')}</button></div><div class="color-mode"><button data-color-mode="background">Fill</button><button data-color-mode="color">Text</button></div><div class="color-palette" role="group" aria-label="Color palette">${colors.map((color,i)=>`<button class="color-swatch" data-color="${color}" style="background:${color}" aria-label="Color ${color}, swatch ${i+1}" title="${color}"></button>`).join('')}</div><div class="color-shade" tabindex="0" role="slider" aria-label="Custom saturation and brightness" aria-valuemin="0" aria-valuemax="100"><span class="color-shade-marker"></span></div><input class="color-hue" type="range" min="0" max="360" aria-label="Hue"><button id="clear-color"></button><label class="custom-color-row">Custom<span class="custom-color-chip" aria-hidden="true"></span><input id="custom-color" aria-label="Custom hex color" maxlength="7" autocomplete="off" spellcheck="false"></label><div class="color-picker-error" role="alert"></div>`;
  const hex=d.querySelector<HTMLInputElement>('#custom-color')!,hue=d.querySelector<HTMLInputElement>('.color-hue')!,shade=d.querySelector<HTMLElement>('.color-shade')!,marker=d.querySelector<HTMLElement>('.color-shade-marker')!,message=d.querySelector<HTMLElement>('.color-picker-error')!;
  let chosen:string|undefined,currentHex='#233c34',hsv=hexToHsv(currentHex);
  const cells=()=>targets.map(target=>{const s=allSheets(book).find(s=>s.id===target.sheet);if(!s||!s.rows.some(r=>r.id===target.row)||!s.columns.some(c=>c.id===target.column))throw Error('The selected cells changed. Reopen the color picker.');return{s,...target};});
  const restore=()=>{for(const target of cells()){const r=target.s.rows.findIndex(r=>r.id===target.row),c=target.s.columns.findIndex(c=>c.id===target.column),td=root.querySelector<HTMLElement>(`td[data-r="${r}"][data-c="${c}"]`);if(td)td.style[property]=getCell(target.s,target.row,target.column).format?.[property]??'';}};
  const position=()=>{const viewport=window.visualViewport,left=viewport?.offsetLeft??0,top=viewport?.offsetTop??0,width=viewport?.width??innerWidth,height=viewport?.height??innerHeight,edge=parseFloat(getComputedStyle(d).getPropertyValue('--dialog-edge'));d.style.setProperty('--dialog-available-height',Math.max(0,height-edge*2)+'px');d.style.setProperty('--dialog-available-width',Math.max(0,width-edge*2)+'px');const button=root.querySelector<HTMLElement>(`[data-action="${property==='color'?'text-color':'background-color'}"]`),rect=button?.getBoundingClientRect(),size=d.getBoundingClientRect();d.style.left=Math.max(left+edge,Math.min(rect?.left??left+edge,left+width-size.width-edge))+'px';d.style.top=Math.max(top+edge,Math.min((rect?.bottom??top)+6,top+height-size.height-edge))+'px';};
  const controls=()=>{hex.value=currentHex.toUpperCase();hue.value=String(hsv.h);shade.style.setProperty('--color-hue',String(hsv.h));marker.style.left=hsv.s*100+'%';marker.style.top=(1-hsv.v)*100+'%';shade.setAttribute('aria-valuenow',String(Math.round(hsv.s*100)));shade.setAttribute('aria-valuetext',`Saturation ${Math.round(hsv.s*100)}%, brightness ${Math.round(hsv.v*100)}%`);d.querySelector<HTMLElement>('.custom-color-chip')!.style.background=currentHex;d.querySelectorAll<HTMLButtonElement>('[data-color]').forEach(b=>b.setAttribute('aria-pressed',String(chosen===b.dataset.color)));d.querySelector('#clear-color')!.setAttribute('aria-pressed',String(chosen===undefined));message.textContent='';};
  const preview=(value:string|undefined)=>{chosen=value;if(value)currentHex=normalizeHex(value);for(const target of cells()){const r=target.s.rows.findIndex(r=>r.id===target.row),c=target.s.columns.findIndex(c=>c.id===target.column),td=root.querySelector<HTMLElement>(`td[data-r="${r}"][data-c="${c}"]`);if(td)td.style[property]=value??'';}owner.pending=true;controls();renderStatus();};
  const commit=()=>{try{if(hex.value.toLowerCase()!==currentHex)preview(normalizeHex(hex.value));}catch(e){message.textContent=e instanceof Error?e.message:String(e);hex.focus();return false;}if(!owner.pending)return true;owner.pending=false;const ok=mutate('Set '+property,()=>{for(const target of cells()){const cell=clone(getCell(target.s,target.row,target.column));cell.format={...cell.format,[property]:chosen};target.s.cells[key(target.row,target.column)]=cell;}});if(!ok)owner.pending=true;renderStatus();position();return ok;};
  const close=(apply=true)=>{if(apply&&!commit())return false;if(!apply&&owner.pending)restore();owner.pending=false;controller.abort();if(colorPicker===owner)colorPicker=undefined;d.close();d.remove();renderStatus();return true;};
  const owner={pending:false,commit,close};colorPicker=owner;
  const mode=(value:'color'|'background')=>{property=value;chosen=current().format?.[property]?.toLowerCase();currentHex=normalizeHex(chosen??(property==='color'?'#233c34':'#ffffff'));hsv=hexToHsv(currentHex);d.querySelector('h2')!.textContent=property==='color'?'Text color':'Cell background color';d.querySelector('#clear-color')!.textContent=property==='color'?'Automatic text color':'No fill';d.querySelectorAll<HTMLButtonElement>('[data-color-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.colorMode===property)));controls();position();};
  d.querySelectorAll<HTMLButtonElement>('[data-color-mode]').forEach(b=>b.onclick=()=>{if(commit())mode(b.dataset.colorMode as 'color'|'background');});
  d.querySelectorAll<HTMLButtonElement>('[data-color]').forEach(b=>b.onclick=()=>{const value=b.dataset.color!;hsv=hexToHsv(value);preview(value);commit();});
  d.querySelector<HTMLButtonElement>('#clear-color')!.onclick=()=>{preview(undefined);commit();};
  hex.oninput=()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value)){const value=normalizeHex(hex.value);hsv=hexToHsv(value);preview(value);commit();}};hex.onchange=()=>{commit();};
  const shadePreview=()=>{preview(hsvToHex(hsv.h,hsv.s,hsv.v));};
  shade.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();shade.focus({preventScroll:true});shade.setPointerCapture(e.pointerId);const update=(event:PointerEvent)=>{const r=shade.getBoundingClientRect();hsv.s=Math.max(0,Math.min(1,(event.clientX-r.left)/r.width));hsv.v=1-Math.max(0,Math.min(1,(event.clientY-r.top)/r.height));shadePreview();};update(e);shade.onpointermove=e=>{if(shade.hasPointerCapture(e.pointerId))update(e);};};
  shade.onpointerup=e=>{if(shade.hasPointerCapture(e.pointerId))shade.releasePointerCapture(e.pointerId);commit();};shade.onpointercancel=()=>{restore();owner.pending=false;mode(property);renderStatus();};
  shade.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopPropagation();if(e.key==='ArrowLeft')hsv.s=Math.max(0,hsv.s-.02);if(e.key==='ArrowRight')hsv.s=Math.min(1,hsv.s+.02);if(e.key==='ArrowUp')hsv.v=Math.min(1,hsv.v+.02);if(e.key==='ArrowDown')hsv.v=Math.max(0,hsv.v-.02);shadePreview();commit();};
  hue.oninput=()=>{hsv.h=Number(hue.value);shadePreview();};hue.onchange=()=>{commit();};
  d.querySelector<HTMLButtonElement>('.close')!.onclick=()=>{close();};d.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(false);}else if(e.key==='Enter'&&e.target===hex){e.preventDefault();e.stopPropagation();commit();}};
  d.onclose=()=>{controller.abort();if(owner.pending)restore();if(colorPicker===owner)colorPicker=undefined;if(hintButton?.closest('dialog')===d)hideShortcutHint();d.remove();renderStatus();};
  document.addEventListener('click',e=>{if(d.contains(e.target as Node))return;const sameButton=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')?.dataset.action===(property==='color'?'text-color':'background-color');if(!close()||sameButton){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,signal:controller.signal});
  window.addEventListener('resize',position,{signal:controller.signal});window.visualViewport?.addEventListener('resize',position,{signal:controller.signal});
  document.body.append(d);d.show();mode(property);
}
function renameSelectedColumn():void {
  const s=sheet(),t=tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id)??allTables(book).find(t=>t.sheet===s.id&&t.columns.some(c=>c.column===s.columns[selected.c].id));
  const col=t?.columns.find(c=>c.column===s.columns[selected.c].id);
  if(!t||!col){askText('Rename column',s.columns[selected.c].label,name=>mutate('Rename column',()=>{s.columns[selected.c].label=name;}));return;}
  const rules=s.validations.filter(v=>v.columns.includes(col.column)&&v.rows.some(row=>t.rows.includes(row))).length;
  dialog('Table column',`<form id="column-name-form"><label>Name<input id="answer" required value="${esc(col.name)}"></label><button class="primary">Rename</button></form><hr><div class="menu"><button id="column-dropdowns">Add / manage dropdowns<small>${rules} applied rules</small></button><button id="column-remove-dropdowns" ${rules?'':'disabled'}>Remove applied dropdowns</button><button id="column-formulas">Add / edit formulas</button></div>`,d=>{
    d.querySelector('form')!.onsubmit=e=>{e.preventDefault();const name=d.querySelector<HTMLInputElement>('#answer')!.value.trim();if(mutate('Rename column',()=>renameColumn(book,t,col.id,name)))d.close();};
    d.querySelector<HTMLButtonElement>('#column-dropdowns')!.onclick=()=>{
      d.close();const c=s.columns.findIndex(c=>c.id===col.column);anchor={r:0,c};selected={r:s.rows.length-1,c};selectionKind='columns';selectionTable=t.id;refreshSelection();openDropdownAssignment();
    };
    d.querySelector<HTMLButtonElement>('#column-remove-dropdowns')!.onclick=()=>{if(mutate('Remove column dropdowns',()=>clearValidations(new Set(t.rows),new Set([col.column]))))d.close();};
    d.querySelector<HTMLButtonElement>('#column-formulas')!.onclick=()=>{d.close();openTableColumnFormula(t.id,col.column);};
  });
}
function openTableColumnFormula(tableId:string,column:string):void{
  const t=allTables(book).find(t=>t.id===tableId),s=t&&allSheets(book).find(s=>s.id===t.sheet);
  if(!t||!s||!t.rows.length){flash('Add a data row before editing this table column.');return;}
  const patterns=tableColumnFormulas(book,t,column);
  dialog('Column formulas',`<form id="column-formula-form"><label>Formula pattern<select id="column-formula-pattern">${patterns.map((p,i)=>`<option value="${i}">Pattern ${i+1} · row ${s.rows.findIndex(r=>r.id===p.row)+1}</option>`).join('')}<option value="-1" ${patterns.length?'':'selected'}>New formula</option></select></label><label>Formula<textarea id="column-formula" rows="4" required spellcheck="false">${esc(patterns.length?displayFormula(patterns[0].formula,book):'=')}</textarea></label><label>Apply to<select id="column-formula-scope"><option value="matching" ${patterns.length?'':'disabled'}>Matching formula pattern; preserve manual overrides</option><option value="calculated" ${patterns.length?'':'selected'}>Calculated and empty cells; preserve manual values</option><option value="all">All data rows; replace manual values</option></select></label><p>Table headers are never changed. Other formula patterns stay intact when editing a matching pattern. Rows with saved manual overrides keep their values and receive the updated restore formula.</p><button class="primary">Apply formula</button></form>`,d=>{
    const picker=d.querySelector<HTMLSelectElement>('#column-formula-pattern')!,input=d.querySelector<HTMLTextAreaElement>('#column-formula')!,scope=d.querySelector<HTMLSelectElement>('#column-formula-scope')!;
    picker.onchange=()=>{const pattern=patterns[Number(picker.value)];input.value=pattern?displayFormula(pattern.formula,book):'=';scope.options[0].disabled=!pattern;scope.value=pattern?'matching':'calculated';};
    d.querySelector('form')!.onsubmit=e=>{e.preventDefault();if(mutate('Edit table column formulas',()=>{
      const current=allTables(book).find(t=>t.id===tableId);if(!current)throw Error('This table was removed.');
      if(!input.value.trim().startsWith('='))throw Error('Enter a formula beginning with =.');
      const formula=compile(input.value,book,s.id,current.rows[0],column);
      applyTableColumnFormula(book,current,column,formula,scope.value as 'matching'|'calculated'|'all',patterns[Number(picker.value)]?.formula);
    }))d.close();};
  });
}
function openStructure():void {
  const items=['Insert row above','Insert column left','Rename column','Move column left','Move column right','Move rows up','Move rows down','Move rows to top','Hide selected rows','Hide selected columns','Unhide all','Set column width','Delete selected rows','Delete selected columns','Clear selected cells','Insert cells, shift right','Insert cells, shift down','Delete cells, shift left','Delete cells, shift up','Duplicate selected rows','Duplicate selected columns'];
  const allowed=(i:number)=>(!referenceId||[0,1,2,5,6,7,11,12,13,14,19].includes(i)||tableSelectionMode&&[3,4,20].includes(i))&&(i!==20||!!scopedSelectionTable()),b=bounds();
  const sections=[{name:'Rows',ops:[0,19,5,6,7,8,12]},{name:'Columns',ops:[1,20,2,3,4,9,11,13]},{name:'Cells',ops:[14,15,16,17,18]}];
  dialog('Rows & columns',`<p class="structure-selection">Selected: rows ${b.r1+1}${b.r2>b.r1?'–'+(b.r2+1):''} · columns ${letters(b.c1)}${b.c2>b.c1?'–'+letters(b.c2):''}</p><div class="structure-sections">${sections.map(section=>`<section><h3>${section.name}</h3>${touchInputDevice&&section.name==='Cells'?'<button data-select-range>Select a range</button>':''}${section.ops.filter(allowed).map(i=>`<button data-op="${i}" ${i<2?`aria-label="Choose number of ${i===0?'rows':'columns'} to insert"`:''} ${[12,13,17,18].includes(i)?'class="structure-delete"':''}>${items[i]}${i<2?` <span class="format-caret">${dropdownArrowHtml}</span>`:''}</button>`).join('')}</section>`).join('')}</div>${allowed(10)?'<div class="structure-footer"><button data-op="10">Unhide all</button></div>':''}`,d=>{
    d.classList.add('structure-dialog');
    const range=d.querySelector<HTMLButtonElement>('[data-select-range]');
    if(range)range.onclick=()=>{d.close();void action('range');};
    d.querySelectorAll<HTMLButtonElement>('[data-op]').forEach(el=>el.onclick=()=>{
      d.close();const op=Number(el.dataset.op),s=sheet();let b=bounds();
      if(![2,10,11,14].includes(op)&&!sheetAxisSelectionAllowed(items[op]))return;
      const owner=scopedSelectionTable();
      if(op===19){duplicateSelectedRows();return;}
      if(op===0||op===1){chooseInsertCount(op===0?'row':'column',op===0?b.r1:b.c1);return;}
      if(referenceId&&(op===12||op===13)){selectionKind=op===12?'rows':'columns';deleteSelection(true);return;}
      if(owner){
        if(op===11){flash('Column width is shared sheet geometry. Turn off Table selection to resize sheet columns.');return;}
        if([3,4,5,6,7,12,13,19,20].includes(op)){
          const axis:'row'|'column'=[3,4,13,20].includes(op)?'column':'row';
          const axes=axis==='row'?s.rows:s.columns,ids=selectedAxisIndices(axis).map(i=>axes[i].id),owned=axis==='row'?owner.rows:owner.columns.map(field=>field.column);
          const indices=owned.map((id,i)=>ids.includes(id)?i:-1).filter(i=>i>=0),first=Math.min(...indices),last=Math.max(...indices);
          if(!indices.length){flash('Select records or fields inside this table.');return;}
          let edit:TableAxisEdit;
          if(op===12||op===13)edit={kind:'delete',ids};else if(op===19||op===20)edit={kind:'duplicate',ids};
          else{const before=op===7?0:op===3||op===5?Math.max(0,first-1):Math.min(owned.length,last+2);edit={kind:'move',ids,boundary:before===owned.length?axes.findIndex(item=>item.id===owned.at(-1))+1:axes.findIndex(item=>item.id===owned[before])};}
          const run=()=>runTableEdit(owner.id,axis,edit,items[op]);
          if(op===12||op===13)confirmAction(items[op]+'?','Only this table is changed. Deleted references become explicit errors.',run);else run();return;
        }
        if(op===8||op===9){const axis=op===8?'row':'column',items=axis==='row'?s.rows:s.columns;mutateMetadata('Hide table members',()=>{s.groups.push({id:uid(),kind:'range',axis,table:owner.id,members:selectedAxisIndices(axis).map(i=>items[i].id),collapsed:true,label:'Hidden members'});},[[...sheetPath(s),'groups']]);return;}
        if(op===10){const groups=s.groups.filter(group=>group.table===owner.id);mutateMetadata('Unhide table members',()=>groups.forEach(group=>group.collapsed=false),groups.map(g=>[...sheetPath(s),'groups',s.groups.indexOf(g),'collapsed']));return;}
      }
      if(op===2){renameSelectedColumn();return;}
      if(op===11){const columns=selectedAxisIndices('column').map(c=>s.columns[c]);askText('Column width (pixels)',String(s.columns[selected.c].width??145),v=>mutateMetadata('Resize columns',()=>{const width=Number(v);if(!Number.isFinite(width)||width<60||width>800)throw Error('Width must be between 60 and 800 pixels.');columns.forEach(c=>c.width=width);},columns.map(c=>[...sheetPath(s),'columns',s.columns.indexOf(c),'width'])));return;}
      if(op===8||op===9){
        const axis=op===8?'row':'column',indices=selectedAxisIndices(axis),axes=axis==='row'?s.rows:s.columns;
        mutateMetadata(items[op],()=>indices.forEach(i=>axes[i].hidden=true),indices.map(i=>[...sheetPath(s),axis==='row'?'rows':'columns',i,'hidden']));return;
      }
      if(op===10){
        mutateMetadata(items[op],()=>{s.rows.forEach(r=>r.hidden=false);s.columns.forEach(c=>c.hidden=false);s.groups.forEach(g=>g.collapsed=false);},[...s.rows.map((_,i)=>[...sheetPath(s),'rows',i,'hidden']),...s.columns.map((_,i)=>[...sheetPath(s),'columns',i,'hidden']),...s.groups.map((_,i)=>[...sheetPath(s),'groups',i,'collapsed'])]);return;
      }
      if(op>=15){const range=requireRectangle('Shifting cells');if(!range)return;b=range;}
      const run=()=>mutate(items[op],()=>{
        switch(op){
          case 3:case 4:{
            const columns=selectedAxisIndices('column'),first=columns[0],last=columns.at(-1)!;
            selected.c=moveColumns(book,s,columns.map(c=>s.columns[c].id),op===3?Math.max(0,first-1):Math.min(s.columns.length,last+2));
            extraSelections=[];anchor={...selected};break;
          }
          case 5:case 6:case 7:{
            protectMasterRowDates();
            const ids=referenceId?selectedReferenceRows():selectedAxisIndices('row').map(r=>s.rows[r].id),view=gridReference(),first=s.rows.findIndex(r=>r.id===ids[0]),last=s.rows.findIndex(r=>r.id===ids.at(-1));
            const slots=view?s.rows.map((r,i)=>view.table?.rows.includes(r.id)?i:-1).filter(i=>i>=0):s.rows.map((_,i)=>i);
            const boundary=op===7?0:op===5?(slots.filter(i=>i<first).at(-1)??first):(slots.find(i=>i>last)??last)+1;
            const at=moveRows(book,s,ids,boundary,view?.table);
            selected.r=at;extraSelections=[];anchor={...selected};page=Math.floor(at/60);break;
          }
          case 8:selectedAxisIndices('row').forEach(r=>s.rows[r].hidden=true);break;
          case 9:selectedAxisIndices('column').forEach(c=>s.columns[c].hidden=true);break;
          case 10:s.rows.forEach(r=>r.hidden=false);s.columns.forEach(c=>c.hidden=false);s.groups.forEach(g=>g.collapsed=false);break;
          case 12:{const rows=selectedAxisIndices('row');if(rows.length===s.rows.length)throw Error('Keep at least one row.');deleteRows(book,s,rows.map(r=>s.rows[r].id));extraSelections=[];break;}
          case 13:{const columns=selectedAxisIndices('column').map(c=>s.columns[c]);if(columns.length===s.columns.length)throw Error('Keep at least one column.');for(const c of columns)deleteColumn(book,s,c.id);extraSelections=[];break;}
          case 14:eachSelected((s,r,c)=>{if(allTables(book).some(t=>t.sheet===s.id&&t.header===s.rows[r].id&&t.columns.some(x=>x.column===s.columns[c].id)))throw Error('Rename table headers explicitly.');setInput(book,s,s.rows[r].id,s.columns[c].id,'');});break;
          case 15:case 16:case 17:case 18:shiftCells(book,s,b,(['right','down','left','up'] as const)[op-15]);break;
        }
      });
      if(op>=12)confirmAction(items[op]+'?', 'This changes the selected range. Deleted references become explicit errors.',run);else run();
    });
  });
}
function convertSelectionToTable():void{
  const s=sheet(),axis:Group['axis']=selectionMode()==='columns'?'column':'row',items=axis==='row'?s.rows:s.columns;
  const roots=selectedAxisIndices(axis).map(index=>items[index].id),ids=summaryMoveMembers(s,axis,roots);
  const gaps=tableMembershipGaps(book).filter(gap=>gap.sheet===s.id&&gap.axis===axis),expectedGeneration=generation;
  const candidates=allTables(book).filter(table=>{
    if(table.sheet!==s.id)return false;
    const members=new Set(axis==='row'?[table.header,...table.rows]:table.columns.map(c=>c.column)),inside=new Set(gaps.filter(gap=>gap.table===table.id).map(gap=>gap.member));
    const ownedRoots=s.groups.filter(group=>group.axis===axis&&group.kind==='summary'&&roots.includes(group.members[0])&&(members.has(group.members[0])||inside.has(group.members[0]))).map(group=>group.members[0]);
    const descendants=new Set(summaryMoveMembers(s,axis,ownedRoots));
    return ids.some(id=>!members.has(id))&&ids.every(id=>members.has(id)||inside.has(id)||descendants.has(id));
  });
  if(!candidates.length){openCreateTable();return;}
  const join=(tableId:string)=>mutate('Join selected rows/columns to table',()=>{
    if(generation!==expectedGeneration)throw Error('The workbook changed. Select the rows/columns again.');
    const table=allTables(book).find(t=>t.id===tableId)!;
    if(axis==='row')addTableRows(book,s,table,ids.filter(id=>id!==table.header&&!table.rows.includes(id)));
    else addTableColumns(book,s,table,ids.filter(id=>!table.columns.some(c=>c.column===id)));
  });
  if(candidates.length===1){join(candidates[0].id);return;}
  dialog('Join selected rows/columns',`<form id="join-table-form"><label>Table<select id="join-table" required><option value="">Choose a surrounding table</option>${candidates.map(table=>`<option value="${table.id}">${esc(table.name)}</option>`).join('')}</select></label><button class="primary">Convert to table</button><p id="join-table-error" role="alert"></p></form>`,d=>{
    d.querySelector<HTMLFormElement>('#join-table-form')!.onsubmit=e=>{e.preventDefault();if(join(d.querySelector<HTMLSelectElement>('#join-table')!.value))d.close();else d.querySelector('#join-table-error')!.textContent=error;};
  });
}
function openCreateTable():void{
  if(!commitDraft())return;
  if(referenceId){flash('Open the worksheet to create a table. Existing DD sources are already connected to their tables.');return;}
  const range=requireRectangle('Create table');if(!range)return;
  const sourceSheet=sheetId,expectedGeneration=generation;
  const name=uniqueName(allTables(book).map(table=>table.name),'Table');
  dialog('Create table',`<form id="create-table-form"><label>Table name<input id="table-name" required value="${esc(name)}"></label><p>Selection: ${letters(range.c1)}${range.r1+1}:${letters(range.c2)}${range.r2+1}</p><label class="inline table-headers-option"><input id="table-has-headers" type="checkbox" checked>My table has headers</label><button class="primary">Create table</button><p class="error" id="table-create-error" role="alert" hidden></p></form>`,d=>{
    const headers=d.querySelector<HTMLInputElement>('#table-has-headers')!,input=d.querySelector<HTMLInputElement>('#table-name')!;
    d.querySelector('form')!.onsubmit=e=>{
      e.preventDefault();
      if(mutate('Create table',()=>{
        if(generation!==expectedGeneration)throw Error('The workbook changed. Close this dialog and select the range again.');
        const table=createTable(book,sourceSheet,range,input.value,headers.checked);
        const s=sheet();anchor={r:s.rows.findIndex(row=>row.id===table.header),c:range.c1};
        selected={r:anchor.r+table.rows.length,c:range.c2};selectionKind='cells';extraSelections=[];
      }))d.close();
      else{const message=d.querySelector<HTMLElement>('#table-create-error')!;message.textContent=error;message.hidden=false;}
    };
    input.focus();input.select();
  });
}
function openTableRename(id:string):void{
  const table=allTables(book).find(table=>table.id===id);if(!table){flash('This table no longer exists.');return;}
  dialog('Table settings',`<form><label>Name<input id="answer" required value="${esc(table.name)}"></label><div class="button-row table-rename-actions"><button class="primary">Apply</button><button type="button" class="danger" id="delete-table">Delete table</button><button type="button" id="see-all-tables">See all tables</button></div><p id="table-rename-error" class="error" role="alert" hidden></p></form>`,d=>{
    d.classList.add('table-rename-dialog');
    const input=d.querySelector<HTMLInputElement>('#answer')!;input.focus();input.select();
    const preferences:Partial<Pick<typeof table,'autoAddSummary'|'autoAddPlain'>>={};
    for(const [property,name]of [['autoAddSummary','Auto-add to summary groups'],['autoAddPlain','Auto-add to plain groups']] as const){
      const line=outlineSwitchLine(name,table[property]??false,toggle=>{
        const enabled=toggle.getAttribute('aria-checked')!=='true';preferences[property]=enabled;
        toggle.setAttribute('aria-checked',String(enabled));toggle.removeAttribute('aria-description');
        line.querySelector('span')!.textContent=name;
      });
      if(table[property]===undefined){
        line.querySelector('span')!.textContent=`${name} (not configured)`;
        line.querySelector('button')!.setAttribute('aria-description','Not configured: existing insertion behavior is unchanged until you set this preference.');
      }
      d.querySelector('.table-rename-actions')!.before(line);
    }
    d.querySelector('form')!.onsubmit=e=>{
      e.preventDefault();const table=allTables(book).find(t=>t.id===id);
      if(!table){const message=d.querySelector<HTMLElement>('#table-rename-error')!;message.textContent='This table no longer exists.';message.hidden=false;return;}
      if(mutateMetadata('Change table settings',()=>{renameTable(book,id,input.value);Object.assign(table,preferences);},[[...tablePath(table),'name'],[...tablePath(table),'autoAddSummary'],[...tablePath(table),'autoAddPlain'],...allTables(book).map(owner=>[...tablePath(owner),'columns'] as Patch['path'])],true))d.close();
      else{const message=d.querySelector<HTMLElement>('#table-rename-error')!;message.textContent=error;message.hidden=false;}
    };
    d.querySelector<HTMLButtonElement>('#delete-table')!.onclick=()=>confirmTableDeletion(id);
    d.querySelector<HTMLButtonElement>('#see-all-tables')!.onclick=()=>{d.close();openTables(true);};
    if(table.name.toLowerCase()==='meals'&&!book.reheatLinks){
      const counterparts=allTables(book).filter(table=>table.name==='FrozenMeals23');
      if(counterparts.length===1){
        const button=document.createElement('button');button.type='button';button.textContent='Link Reheat instructions';
        d.querySelector('.table-rename-actions')!.append(button);
        button.onclick=()=>{
          const message=d.querySelector<HTMLElement>('#table-rename-error')!;
          try{
            const plan=prepareReheatLinks(book,id,counterparts[0].id);
            d.close();
            confirmAction('Link Reheat instructions?',`Preserve ${plan.rows.length} matching records in Meals Reheat, after Portions. The new column starts hidden in a plain group. Editing either linked text cell updates the same value. Update Fnt on every device before syncing: older clients cannot open this workbook after setup, even after Undo. Change a meal selection separately from its instructions.`,()=>{
              mutate('Link Reheat instructions',()=>{book=applyReheatLinks(book,plan);});
            });
          }catch(e){message.textContent=e instanceof Error?e.message:String(e);message.hidden=false;}
        };
      }
    }
  });
}
function confirmTableDeletion(id:string):void{
  const table=allTables(book).find(table=>table.id===id);if(!table){flash('This table no longer exists.');return;}
  dialog('Delete table?',`<p>Delete <strong>${esc(table.name)}</strong>?</p><p>Cell contents remain on the sheet. Formulas, dropdown sources and links referring to this table will show reference errors. Undo can restore the table.</p><div class="button-row"><button type="button" id="cancel-table-delete">Cancel</button><button type="button" class="danger" id="confirm-table-delete">Delete table</button></div>`,d=>{
    d.querySelector<HTMLButtonElement>('#cancel-table-delete')!.onclick=()=>{d.close();openTables();};
    d.querySelector<HTMLButtonElement>('#confirm-table-delete')!.onclick=()=>{if(mutate('Delete table',()=>{if(!allTables(book).some(table=>table.id===id))throw Error('This table no longer exists.');replaceTables(book,allTables(book).filter(table=>table.id!==id));}))d.close();};
  });
}
function openTables(showAll=false):void {
  const s=sheet(),active=selectionKind==='cells'&&!extraSelections.length&&anchor.r===selected.r&&anchor.c===selected.c?tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id):undefined;
  if(active&&!showAll){openTableRename(active.id);return;}
  dialog('Table manager',`<label class="table-manager-sort">Sort<select id="table-manager-sort" aria-label="Sort tables"><option value="activity">Last activity</option><option value="frequent">Frequently used</option><option value="az">A-Z</option><option value="za">Z-A</option></select></label><form>${sourcePickerBodyHtml}<div class="button-row"><button type="button" id="create-table" class="primary" aria-keyshortcuts="Control+t Meta+t">Create table from selection</button></div><p id="table-manager-error" class="error" role="alert" hidden></p></form>`,d=>{
    d.classList.add('dropdown-assignment','table-manager');d.querySelector('form')!.onsubmit=e=>e.preventDefault();
    const cards=d.querySelector<HTMLElement>('#dropdown-source-cards')!,message=d.querySelector<HTMLElement>('#table-manager-error')!;
    const sort=d.querySelector<HTMLSelectElement>('#table-manager-sort')!;sort.value=book.tableManagerSort??'activity';mountSelectDropdown(sort);
    const picker=mountSourcePicker(d,{grid:true,viewControls:false,searchLabel:'Search tables',placeholder:'Search tables or sheets…',render:(grid,query,sourcePage)=>{
      cards.replaceChildren();
      const matching=sortedTables(book,book.tableManagerSort??'activity').filter(table=>`${table.name} ${allSheets(book).find(sheet=>sheet.id===table.sheet)!.name}`.toLowerCase().includes(query));
      for(const table of sourcePage(matching)){
        const owner=allSheets(book).find(sheet=>sheet.id===table.sheet)!;
        if(!`${table.name} ${owner.name}`.toLowerCase().includes(query))continue;
        const card=document.createElement('div');card.className=`${grid?'dropdown-source-card':'dropdown-source-row'} table-manager-card`;card.dataset.tableId=table.id;
        const title=document.createElement('button');title.type='button';title.className='table-manager-name';title.textContent=table.name;title.setAttribute('aria-label',`Table name: ${table.name}`);title.title='Double-click to rename; press Enter when focused';
        const edit=()=>{
          const current=allTables(book).find(candidate=>candidate.id===table.id)!;
          const editor=document.createElement('div'),input=document.createElement('input'),save=document.createElement('button');
          editor.className='table-manager-name-editor';input.value=current.name;input.setAttribute('aria-label','Table name');save.type='button';save.textContent='Save';
          const commit=()=>{if(mutateMetadata('Rename table',()=>renameTable(book,current.id,input.value),[[...tablePath(current),'name'],...allTables(book).map(owner=>[...tablePath(owner),'columns'] as Patch['path'])],true)){message.hidden=true;picker.refresh();}else{message.textContent=error;message.hidden=false;}};
          save.onclick=commit;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit();}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();picker.refresh();}};
          editor.append(input,save);title.replaceWith(editor);input.focus();input.select();
        };
        title.ondblclick=edit;title.onkeydown=e=>{if(e.key==='Enter'||e.key==='F2'||e.key===' '){e.preventDefault();edit();}};
        const remove=document.createElement('button');remove.type='button';remove.className='danger';remove.textContent='Delete table';remove.setAttribute('aria-label',`Delete ${table.name} table`);
        remove.onclick=()=>confirmTableDeletion(table.id);
        const detail=document.createElement('small'),sheetLink=document.createElement('button');detail.className='table-manager-sheet';
        sheetLink.type='button';sheetLink.className='table-manager-sheet-link';sheetLink.textContent=owner.name;sheetLink.setAttribute('aria-label',`Go to ${table.name} on ${owner.name}`);
        sheetLink.onclick=()=>{
          const r=owner.rows.findIndex(row=>row.id===table.header),c=owner.columns.findIndex(column=>column.id===table.columns[0].column);
          const hiddenGroups=owner.groups.filter(group=>group.collapsed&&(!group.table||group.table===table.id)&&outlineMembers(group,owner.groups).includes(group.axis==='row'?table.header:table.columns[0].column));
          referenceId=undefined;workbookView=undefined;sheetId=owner.id;selected={r,c};anchor={...selected};selectionKind='cells';extraSelections=[];extendHeaderSelection=false;movingRows=movingColumns=undefined;
          selectionScope=tableSelectionMode?table.id:undefined;tableSelectionTarget=tableSelectionMode?table.id:undefined;
          selectedTabs.clear();selectedTabs.add(owner.id);tabSelectionAnchor=owner.id;scrollTarget=r;page=Math.floor(r/60);d.close();
          if(owner.rows[r].hidden||owner.columns[c].hidden||hiddenGroups.length)mutate('Reveal table',()=>{owner.rows[r].hidden=false;owner.columns[c].hidden=false;hiddenGroups.forEach(group=>group.collapsed=false);});
          else render();
          root.querySelector<HTMLElement>(`td[data-r="${r}"][data-c="${c}"]`)?.scrollIntoView({block:'nearest',inline:'nearest'});
          root.querySelector<HTMLElement>('#grid-scroll')!.focus({preventScroll:true});rememberView();
        };
        detail.append(sheetLink,document.createTextNode(` · ${table.rows.length} rows / ${table.columns.length} columns`));
        const preview=document.createElement('div');preview.className='table-manager-preview';const fields=table.columns.slice(0,4);
        preview.innerHTML=`<table aria-label="${esc(table.name)} preview"><thead><tr>${fields.map(field=>`<th>${esc(field.name)}</th>`).join('')}</tr></thead><tbody>${table.rows.slice(0,4).map(row=>`<tr>${fields.map(field=>`<td>${esc(cellText(getCell(owner,row,field.column),owner,owner.rows.findIndex(item=>item.id===row),owner.columns.findIndex(column=>column.id===field.column)))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
        card.append(title,remove,detail,preview);cards.append(card);
      }
      if(!cards.children.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='No matching tables';cards.append(empty);}
    }});
    sort.onchange=()=>{
      const value=sort.value;if(value!=='activity'&&value!=='frequent'&&value!=='az'&&value!=='za'){flash('Unknown table sort.');return;}
      book.tableManagerSort=value;changed('Sort tables',false,false,capturePatch(book,[['tableManagerSort']]));renderStatus();picker.refresh();
    };
    d.querySelector<HTMLButtonElement>('#create-table')!.onclick=()=>{d.close();openCreateTable();};
  });
}
function clearValidations(selectedRows?:Set<string>,selectedColumns?:Set<string>):void {
  const s=sheet(),b=bounds(),rows=selectedRows??new Set(s.rows.filter((r,i)=>i>=b.r1&&i<=b.r2&&(!gridReference()||gridReference()!.rows.includes(r.id))).map(r=>r.id)),cols=selectedColumns??new Set(s.columns.filter((c,i)=>i>=b.c1&&i<=b.c2&&(!gridReference()||gridReference()!.columns.includes(c.id))).map(c=>c.id));
  s.validations=s.validations.flatMap(v=>{
    if(!v.rows.some(r=>rows.has(r))||!v.columns.some(c=>cols.has(c)))return[v];
    const remainingRows=v.rows.filter(r=>!rows.has(r)),remainingCols=v.columns.filter(c=>!cols.has(c)),result:typeof s.validations=[];
    if(remainingRows.length)result.push({...v,rows:remainingRows});
    if(remainingCols.length)result.push({...v,id:uid(),rows:v.rows.filter(r=>rows.has(r)),columns:remainingCols});
    return result;
  });
}
function openGroups():void {
  if(!commitDraft())return;
  groupManager?.close();document.querySelector('dialog')?.remove();
  const id=sheetId,panel=document.createElement('aside'),controller=new AbortController();let located:string|undefined;
  const cards=new Map<string,HTMLElement>(),cached=new Map<string,{signature:string;html:string}>();
  let structureSignature='',structureVersion=0,refreshNumber=0;
  let observer:IntersectionObserver|undefined;
  let hydrateFocus:((el:HTMLElement)=>void)|undefined;
  panel.addEventListener('focusin',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('[data-group-card]');if(el)hydrateFocus?.(el);},{signal:controller.signal});
  panel.className='dialog-surface group-manager';panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','group-manager-title');
  const affected=(g:Sheet['groups'][number],s:Sheet)=>new Set(g.kind==='summary'?g.members:outlineMembers(g,s.groups));
  const coordinates=(g:Sheet['groups'][number],s:Sheet,effective=true)=>{
    const ids=effective?affected(g,s):new Set(g.members),positions=(g.axis==='row'?s.rows:s.columns).map((item,i)=>ids.has(item.id)?i:-1).filter(i=>i>=0),chunks:string[]=[];
    for(let at=0;at<positions.length;){const start=positions[at];let end=start;while(at+1<positions.length&&positions[at+1]===end+1)end=positions[++at];const name=(n:number)=>g.axis==='row'?String(n+1):letters(n);chunks.push(start===end?name(start):name(start)+'-'+name(end));at++;}
    return `${g.axis==='row'?'Rows':'Columns'} ${chunks.join(', ')||'(removed)'}`;
  };
  const paint=()=>{
    const s=allSheets(book).find(s=>s.id===id),g=s?.groups.find(g=>g.id===located),members=g&&s?affected(g,s):new Set<string>();
    root.querySelectorAll<HTMLElement>('td[data-r],th[data-row-select],th[data-col]').forEach(el=>{
      const r=Number(el.dataset.r??el.dataset.rowSelect),c=Number(el.dataset.c??el.dataset.col);
      el.classList.toggle('group-located',!!g&&sheetId===id&&(g.axis==='row'?!!s?.rows[r]&&members.has(s.rows[r].id):!!s?.columns[c]&&members.has(s.columns[c].id))&&(!g.table||!!s?.rows[r]&&!!s?.columns[c]&&groupContainsCell(book,s,g,s.rows[r].id,s.columns[c].id)));
    });
    root.querySelectorAll<HTMLElement>('.grid [data-group-id]').forEach(el=>el.classList.toggle('group-located',el.dataset.groupId===located));
  };
  const close=()=>{refreshNumber++;controller.abort();observer?.disconnect();panel.remove();located=undefined;paint();groupManager=undefined;};
  const refresh=()=>{
    const s=allSheets(book).find(s=>s.id===id);if(!s||sheetId!==id){close();return;}
    const refreshVersion=++refreshNumber;
    const owner=scopedSelectionTable(),local=tableSelectionMode||!!owner,visibleGroups=s.groups.filter(group=>!local||group.table===owner?.id);
    const focus=panel.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset:undefined;
    const scroll=panel.querySelector('.group-card-list')?.scrollTop??0;
    const allRows=s.rows.map((r,i)=>({...r,i})),allColumns=s.columns.map((c,i)=>({...c,i}));
    const tables=new Map(allTables(book).filter(t=>t.sheet===s.id).map(t=>[t.id,t]));
    const layouts=new Map([...tables.values()].map(t=>{
      const rows=new Set([t.header,...t.rows]),columns=new Set(t.columns.map(c=>c.column));
      return[t.id,{rows:allRows.filter(r=>rows.has(r.id)),columns:allColumns.filter(c=>columns.has(c.id))}] as const;
    }));
    const shape=JSON.stringify([s.name,s.groups.map(g=>[g.id,g.axis,g.table,g.kind,g.members]),s.rows.map(r=>r.id),s.columns.map(c=>c.id),[...tables.values()]]);
    if(shape!==structureSignature){structureSignature=shape;structureVersion++;}
    const preview=(g:Sheet['groups'][number])=>{
      const members=affected(g,s),layout=g.table?layouts.get(g.table):{rows:allRows,columns:allColumns};
      const sample=<T,>(items:T[]):T[]=>items.length>4?[...items.slice(0,3),items.at(-1)!]:items;
      const rows=g.axis==='row'?sample((layout?.rows??[]).filter(r=>members.has(r.id))):(layout?.rows??[]).slice(0,3),columns=g.axis==='column'?sample((layout?.columns??[]).filter(c=>members.has(c.id))):(layout?.columns??[]).slice(0,3);
      return `<div class="group-cell-preview"><table class="spreadsheet-grid" aria-label="${esc(coordinates(g,s))} cell preview"><thead><tr><th>Row</th>${columns.map(c=>`<th class="${g.kind==='summary'&&g.axis==='column'&&c.id===g.members[0]?'preview-summary':''}">${letters(c.i)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr class="${g.kind==='summary'&&g.axis==='row'&&r.id===g.members[0]?'preview-summary':''}"><th>${r.i+1}</th>${columns.map(c=>{const value=cellText(getCell(s,r.id,c.id),s,r.i,c.i);return`<td class="${g.kind==='summary'&&g.axis==='column'&&c.id===g.members[0]?'preview-summary':''}" title="${esc(value)}">${esc(value)||'<span class="muted">(blank)</span>'}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;
    };
    if(!panel.firstChild)panel.innerHTML=`<div class="dialog-heading"><h1 class="dialog-title" id="group-manager-title"></h1><button type="button" class="close" aria-label="Close group manager">${toolbarIcon('close')}</button></div>
      <div class="group-type-guide"><p><strong>Summary group</strong> keeps its summary row/column visible and hides the details.</p><p><strong>Plain group</strong> hides all its members. A selected summary also hides its entire group.</p></div>
      <div class="group-create-controls">${(['summary','range'] as const).map(kind=>`<div><strong>${kind==='summary'?'Summary':'Plain'}</strong>${(['row','column'] as const).map(axis=>`<button data-create-kind="${kind}" data-create-axis="${axis}">${axis==='row'?'Group selected rows':'Group selected columns'}</button>`).join('')}</div>`).join('')}</div>
      <button id="ungroup-all-plain"></button><div class="group-card-list"></div>`;
    panel.querySelector('#group-manager-title')!.textContent=`Groups on ${s.name}`;
    const ungroup=panel.querySelector<HTMLButtonElement>('#ungroup-all-plain')!;
    ungroup.disabled=!(local?visibleGroups.some(group=>group.kind!=='summary'):allSheets(book).some(s=>s.groups.some(g=>g.kind!=='summary')));
    ungroup.textContent=`Ungroup all plain groups (${local?owner?.name??'this sheet':'workbook'})`;
    const list=panel.querySelector<HTMLElement>('.group-card-list')!;
    const cardHtml=(g:Group)=>{
        const summary=g.kind==='summary',rootAt=(g.axis==='row'?s.rows:s.columns).findIndex(item=>item.id===g.members[0]),count=affected(g,s).size;
        const owner=g.table?tables.get(g.table):undefined;
        return `<div class="group-card-heading"><strong>${summary?'Summary group':'Plain group'} · ${g.table?`Table: ${esc(owner?.name??'(removed)')}`:'Sheet'}</strong><span>${esc(coordinates(g,s))}</span></div>
          <p>${summary?`Summary ${g.axis} ${g.axis==='row'?rootAt+1:letters(rootAt)} stays visible; ${Math.max(0,count-1)} detail${count===2?'':'s'} ${g.collapsed?'hidden':'shown'}.`:`All ${count} ${g.axis}${count===1?'':'s'} ${g.collapsed?'hidden':'shown'}.${count>g.members.length?` Selected ${esc(coordinates(g,s,false).toLowerCase())} includes a summary and its details.`:''}`}</p>
          ${preview(g)}<div class="group-card-actions"><button data-locate="${g.id}">Locate on sheet</button><button data-toggle="${g.id}">${g.collapsed?'Show':'Hide'} ${summary?'details':'group'}</button><button data-ungroup="${g.id}">Ungroup</button></div>`;
    };
    const show=(el:HTMLElement,g:Group)=>{
      const signature=JSON.stringify([displayedVersion,structureVersion,g]);
      let prior=cached.get(g.id);
      const changed=prior?.signature!==signature;
      if(changed){prior={signature,html:cardHtml(g)};cached.set(g.id,prior);}
      if(changed||el.dataset.lazy!=='false')el.innerHTML=prior!.html;
      el.dataset.lazy='false';el.classList.toggle('located',located===g.id);
    };
    hydrateFocus=el=>{const g=s.groups.find(g=>g.id===el.dataset.groupCard);if(g)show(el,g);};
    observer?.disconnect();
    observer=new IntersectionObserver(entries=>{
      if(refreshVersion!==refreshNumber)return;
      for(const entry of entries){
        const el=entry.target as HTMLElement,g=s.groups.find(g=>g.id===el.dataset.groupCard);if(!g)continue;
        if(entry.isIntersecting)show(el,g);
        else if(!el.contains(document.activeElement)&&visibleGroups.length>20){
          el.style.minHeight=`${entry.boundingClientRect.height}px`;el.replaceChildren();el.dataset.lazy='true';
        }
      }
    },{root:list,rootMargin:'200px'});
    const ids=new Set(visibleGroups.map(g=>g.id));
    for(const [id,el]of cards)if(!ids.has(id)){el.remove();cards.delete(id);cached.delete(id);}
    if(!visibleGroups.length){list.textContent='No groups on this sheet. Select rows or columns on the sheet, then choose Summary or Plain above.';}
    else{
      if(!cards.size)list.replaceChildren();
      visibleGroups.forEach((g,i)=>{
        let el=cards.get(g.id);
        if(!el){el=document.createElement('section');el.className='group-card';el.tabIndex=0;el.dataset.groupCard=g.id;el.dataset.lazy='true';el.setAttribute('aria-label',g.label);cards.set(g.id,el);}
        if(list.children[i]!==el)list.insertBefore(el,list.children[i]??null);
        if(visibleGroups.length<=20||i<4&&scroll===0||el.dataset.lazy==='false')show(el,g);
        observer!.observe(el);
      });
    }
    panel.querySelector<HTMLButtonElement>('.close')!.onclick=close;
    panel.querySelector<HTMLButtonElement>('#ungroup-all-plain')!.onclick=()=>{void action('ungroup-plain');};
    panel.querySelectorAll<HTMLButtonElement>('[data-create-kind]').forEach(el=>el.onclick=()=>groupSelected(false,el.dataset.createAxis as 'row'|'column',el.dataset.createKind as 'summary'|'range'));
    list.onclick=e=>{
      const el=(e.target as HTMLElement).closest<HTMLButtonElement>('button');
      if(!el||!commitDraft())return;
      if(el.dataset.toggle){const g=sheet().groups.find(g=>g.id===el.dataset.toggle)!;mutateMetadata('Toggle group',()=>{g.collapsed=!g.collapsed;},[[...sheetPath(),'groups',sheet().groups.indexOf(g),'collapsed']]);return;}
      if(el.dataset.ungroup){mutateMetadata('Ungroup',()=>{sheet().groups=sheet().groups.filter(g=>g.id!==el.dataset.ungroup);},[[...sheetPath(),'groups']]);return;}
      if(!el.dataset.locate)return;located=el.dataset.locate;
      const g=sheet().groups.find(g=>g.id===located)!,members=affected(g,sheet());
      if(g.axis==='row'){scrollTarget=Math.min(...sheet().rows.map((r,i)=>members.has(r.id)?i:Infinity));render();}
      else{refresh();const positions=sheet().columns.map((c,i)=>members.has(c.id)?i:-1).filter(i=>i>=0),th=root.querySelector<HTMLElement>(`th[data-col="${Math.min(...positions)}"]`)??root.querySelector<HTMLElement>(`.grid [data-group-id="${g.id}"]`);th?.scrollIntoView({block:'nearest',inline:'start'});}
      paint();
    };
    panel.querySelector('.group-card-list')!.scrollTop=scroll;
    if(focus){const attr=focus.toggle?'data-toggle':focus.ungroup?'data-ungroup':focus.locate?'data-locate':undefined;if(attr)panel.querySelector<HTMLButtonElement>(`[${attr}="${focus.toggle??focus.ungroup??focus.locate}"]`)?.focus({preventScroll:true});}
    paint();
  };
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}e.stopPropagation();},{signal:controller.signal});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&draft===undefined){e.preventDefault();e.stopPropagation();close();}},{capture:true,signal:controller.signal});
  groupManager={refresh,paint,close};document.body.append(panel);refresh();
}
function groupingSelection(kind:'summary'|'range',axis:'row'|'column'):{members:string[];targets:Group[]}{
  const s=sheet(),view=gridReference(),members=axis==='row'
    ?selectedAxisIndices('row').map(i=>s.rows[i]).filter(r=>!view||view.rows.includes(r.id)).map(r=>r.id)
    :selectedAxisIndices('column').map(i=>s.columns[i]).filter(c=>!view||view.columns.includes(c.id)).map(c=>c.id);
  const chosen=new Set(members),groups=s.groups.filter(g=>g.table===selectionScope&&g.axis===axis&&(g.kind??'range')===kind);
  const exact=groups.find(g=>g.members.length===chosen.size&&g.members.every(id=>chosen.has(id)));
  const containing=groups.filter(g=>members.length&&members.every(id=>g.members.includes(id))).sort((a,z)=>a.members.length-z.members.length);
  const inside=groups.filter(g=>g.members.every(id=>chosen.has(id)));
  return{members,targets:exact?[exact]:containing.length?[containing[0]]:inside.filter(g=>!inside.some(parent=>parent.id!==g.id&&parent.members.length>g.members.length&&g.members.every(id=>parent.members.includes(id))))};
}
function toggleSelectedGroup(kind:'summary'|'range',axis?:'row'|'column'):void{
  if(!commitDraft()||!editableReference())return;
  axis??=selectionMode()==='rows'?'row':selectionMode()==='columns'?'column':undefined;
  if(!axis){
    dialog(kind==='summary'?'Summary group':'Plain group','<div class="button-row"><button data-toggle-group-axis="row">Rows</button><button data-toggle-group-axis="column">Columns</button></div>',d=>{
      d.querySelectorAll<HTMLButtonElement>('[data-toggle-group-axis]').forEach(button=>button.onclick=()=>{d.close();toggleSelectedGroup(kind,button.dataset.toggleGroupAxis as 'row'|'column');});
    });return;
  }
  groupSelected(groupingSelection(kind,axis).targets.length>0,axis,kind);
}
function groupSelected(remove=false,axis?:'row'|'column',kind:'summary'|'range'='summary'):void {
  if(!commitDraft()||!editableReference())return;
  if(extraSelections.some(area=>area.table!==selectionScope)){flash('Group one table or sheet scope at a time. Mixed-scope selections remain separate.');return;}
  axis??=selectionMode()==='rows'?'row':selectionMode()==='columns'?'column':undefined;
  if(!axis){
    dialog(remove?'Ungroup selection':'Group selection','<div class="button-row"><button data-group-axis="row">Rows</button><button data-group-axis="column">Columns</button></div>',d=>{
      d.querySelectorAll<HTMLButtonElement>('[data-group-axis]').forEach(button=>button.onclick=()=>{d.close();groupSelected(remove,button.dataset.groupAxis as 'row'|'column',kind);});
    });return;
  }
  const s=sheet(),b=bounds(),{members,targets}=groupingSelection(kind,axis);
  const chosen=new Set(members),groups=s.groups.filter(g=>g.table===selectionScope&&g.axis===axis&&(g.kind??'range')===kind),exact=groups.find(g=>g.members.length===chosen.size&&g.members.every(id=>chosen.has(id)));
  mutateMetadata(remove?'Ungroup selection':'Group selection',()=>{
    if(!members.length)throw Error('Select rows or columns to group.');
    if(!remove){
      if(exact)throw Error('That selection is already grouped.');
      if(kind==='summary'&&members.length<2)throw Error('Select the summary row or column together with at least one detail.');
      s.groups.push({id:uid(),axis,members,kind,collapsed:false,...(selectionScope?{table:selectionScope}:{}),label:axis==='row'?`Rows ${b.r1+1}-${b.r2+1}`:`Columns ${letters(b.c1)}-${letters(b.c2)}`});return;
    }
    if(!targets.length)throw Error('No complete or containing group matches this selection.');
    const ids=new Set(targets.map(g=>g.id));s.groups=s.groups.filter(g=>!ids.has(g.id));
  },[[...sheetPath(s),'groups']]);
}
function openBlock():void {
  const s=sheet(),t=tableAt(book,s.id,s.rows[selected.r].id,s.columns[selected.c].id)??allTables(book).find(t=>t.sheet===s.id);
  if(!t){flash('Choose a table with Meal, Date, isMeal, or isDay columns. Other tables still support ordinary row groups.');return;}
  const find=(name:string)=>t.columns.find(c=>c.name.toLowerCase()===name.toLowerCase());
  const flag=find('isDay')??find('isMeal'),label=find('Meal')??find('Weight'),date=find('Date');
  if(!label&&!flag){flash('This table has no meal/day header marker. Use ordinary row groups.');return;}
  let members:string[]=[],blockIssue='';
  try{members=positionalBlock(book,s,t,s.rows[selected.r].id,engine);}catch(e){blockIssue=e instanceof Error?e.message:String(e);}
  const positions=members.map(id=>s.rows.findIndex(r=>r.id===id));
  const isDay=!!find('isDay')||(!find('Meal')&&!!date),title=isDay?'Day':'Meal',local=tableSelectionMode;
  const groupDetails=(ids:string[])=>{if(ids.length<2)throw Error('Add detail rows to this block first.');sheet().groups.push({id:uid(),axis:'row',members:ids,kind:'summary',collapsed:true,label:`${title} details`,...(local?{table:t.id}:{})});};
  dialog(`${title} blocks`, `<p>A block runs from one header record to the next. Moving ingredients across a header still changes membership. Existing formulas are never silently repaired.</p>${blockIssue?`<p>${esc(blockIssue)}</p>`:''}<div class="menu"><button id="group-top" ${members.length?'':'disabled'}>Group & move to top</button><button id="select-block" ${members.length?'':'disabled'}>Select current block (${members.length} records)</button><button id="move-block" ${members.length?'':'disabled'}>Move current block below table header</button><button id="collapse-block" ${members.length?'':'disabled'}>Group block details for collapse</button></div><hr><h3>New ${title.toLowerCase()} header</h3><form id="new-block"><label>${isDay?'Date':'Meal name'}<input id="block-label" ${isDay?'type="date"':''} required></label><label>Status<select id="block-status"><option>real</option>${local?'':'<option>planned</option>'}<option>hypothetical</option></select></label><button class="primary">Create explicit ${title.toLowerCase()}</button></form><p class="muted">Only newly created headers get default totals, including an explicit end-of-table bound. Imported header formulas remain unchanged.${local?' Planned status is sheet-wide; turn off Table selection to use it.':''}</p>`,d=>{
    d.querySelector<HTMLButtonElement>('#group-top')!.onclick=()=>{
      if(!sheetAxisSelectionAllowed('Moving rows')){d.close();return;}
      if(local){d.close();runTableEdit(t.id,'row',{kind:'move',ids:members,boundary:s.rows.findIndex(row=>row.id===t.header)+1},'Group & move block to top',{finish:ids=>{if(ids.length>1&&!sheet().groups.some(group=>group.table===t.id&&group.kind==='summary'&&group.members[0]===ids[0]))groupDetails(ids);}});return;}
      mutate('Group & move block to top',()=>{
      protectMasterRowDates();
      const at=groupBlockToTop(book,s,t,s.rows[selected.r].id);selected={r:at,c:0};anchor={...selected};selectionKind='cells';scrollTarget=at;
    });d.close();};
    d.querySelector<HTMLButtonElement>('#select-block')!.onclick=()=>{const fields=t.columns.map(field=>s.columns.findIndex(column=>column.id===field.column));anchor={r:Math.min(...positions),c:local?Math.min(...fields):0};selected={r:Math.max(...positions),c:local?Math.max(...fields):s.columns.length-1};selectionKind=local?'rows':'cells';selectionScope=local?t.id:undefined;scrollTarget=anchor.r;page=Math.floor(anchor.r/60);render();d.close();};
    d.querySelector<HTMLButtonElement>('#move-block')!.onclick=()=>{
      if(!sheetAxisSelectionAllowed('Moving rows')){d.close();return;}
      if(local){d.close();runTableEdit(t.id,'row',{kind:'move',ids:members,boundary:s.rows.findIndex(row=>row.id===t.header)+1},'Move whole block');return;}
      mutate('Move whole block',()=>{
      protectMasterRowDates();
      if(!label&&!flag)throw Error('This table has no recognized meal/day header marker. Use explicit row selection instead.');
      const at=moveRows(book,s,members,s.rows.findIndex(r=>r.id===t.header)+1);
      selected={r:at,c:0};anchor={...selected};selectionKind='cells';page=Math.floor(at/60);
    });d.close();};
    d.querySelector<HTMLButtonElement>('#collapse-block')!.onclick=()=>{mutate('Group block details',()=>groupDetails(members));d.close();};
    const masterDay=isDay&&!referenceId&&isMasterSheet(book,s);
    if(masterDay)d.querySelector<HTMLSelectElement>('#block-status')!.onchange=()=>{
      const hypothetical=d.querySelector<HTMLSelectElement>('#block-status')!.value==='hypothetical',input=d.querySelector<HTMLInputElement>('#block-label')!;
      input.required=!hypothetical;input.disabled=hypothetical;
    };
    d.querySelector('form')!.onsubmit=e=>{
      e.preventDefault();const text=d.querySelector<HTMLInputElement>('#block-label')!.value,status=d.querySelector<HTMLSelectElement>('#block-status')!.value as 'real'|'planned'|'hypothetical';
      if(masterDay){
        const serial=status==='hypothetical'?undefined:parseDateInput(text);
        if(status!=='hypothetical'&&serial===undefined){flash('Choose a valid day date.');return;}
        if(mutate(`Create ${status} day`,()=>{
          const result=createMasterDay(book,s,status==='hypothetical',local,{date:serial,advance:status==='real'});
          if(result.created)s.rows.find(row=>row.id===result.row)!.status=status;
          if(status==='hypothetical')showHypothetical=true;
          selected={r:s.rows.findIndex(row=>row.id===result.row),c:s.columns.findIndex(column=>column.id===masterLogging(book,s).label.column)};anchor={...selected};selectionKind='cells';scrollTarget=selected.r;
        }))d.close();
        return;
      }
      const createHeader=(row:string)=>{
        const s=sheet(),updated=allTables(book).find(table=>table.id===t.id)!,r=s.rows.find(item=>item.id===row)!;
        if(isDay&&!date)throw Error('This table needs a Date column to create an explicit day.');
        if(!isDay&&!find('Meal'))throw Error('This table needs a Meal column to create a meal header.');
        if(local){if(status==='planned')throw Error('Planned status is sheet-wide. Turn off Table selection first.');r.hypotheticalTables??={};r.hypotheticalTables[t.id]=status==='hypothetical';}
        else r.status=status;
        if(isDay){
          const [year,month,day]=text.split('-').map(Number),serial=excelDate(year,month,day);
          if(year<1900||serial===undefined||excelDateText(serial)!==text)throw Error('Choose a valid date from 1900-01-01 through 9999-12-31.');
          setInput(book,s,r.id,date!.column,String(serial));const cell=s.cells[key(r.id,date!.column)];cell.format={...cell.format,number:'date',excelNumberFormat:undefined};if(flag)setInput(book,s,r.id,flag.column,'TRUE');
        }
        else{setInput(book,s,r.id,find('Meal')!.column,text);if(flag)setInput(book,s,r.id,flag.column,'TRUE');}
        const portions=find('Portions');if(portions)setInput(book,s,r.id,portions.column,'1');
        for(const c of updated.columns)if(/^(Calories(?: \(kcal\))?|(?:Fat|Carbs|Sugar|Protein) \(g\)|Sodium \(mg\))$/i.test(c.name))setInput(book,s,r.id,c.column,defaultHeaderFormula(book,updated,c.id));
      };
      const at=Math.max(s.rows.findIndex(r=>r.id===t.header)+1,...t.rows.map(id=>s.rows.findIndex(r=>r.id===id)+1));
      if(local){d.close();runTableEdit(t.id,'row',{kind:'insert',boundary:at,count:1},`Create ${title.toLowerCase()}`,{finish:ids=>createHeader(ids[0])});return;}
      mutate(`Create ${title.toLowerCase()}`,()=>{
        const r=addRow(book,s,at,t);createHeader(r.id);
        selected={r:at,c:0};anchor={...selected};selectionKind='cells';page=Math.floor(at/60);
      });d.close();
    };
  });
}
function openReferences(id?:string,notice=''):void{
  if(!commitDraft())return;
  if(!referenceId){const grid=root.querySelector<HTMLElement>('#grid-scroll');workbookView={sheet:sheetId,selected:{...selected},anchor:{...anchor},kind:selectionKind,scope:selectionScope,tableMode:tableSelectionMode,target:tableSelectionTarget,scroll:grid?.scrollTop??0,left:grid?.scrollLeft??0};}
  referenceId=id??referenceId??book.references?.find(s=>!s.workbookOnly&&s.kind!=='units'&&s.kind!=='conversions')?.id;
  if(!referenceId){newReference(referenceHost());return;}
  document.querySelector<HTMLDialogElement>('dialog')?.close();
  const view=gridReference();if(view?.sheet){sheetId=view.sheet.id;const row=view.rows[1]??view.rows[0];selected={r:Math.max(0,view.sheet.rows.findIndex(r=>r.id===row)),c:Math.max(0,view.sheet.columns.findIndex(c=>c.id===view.columns[0]))};anchor={...selected};}
  referenceNotice=notice;selectionKind='cells';movingRows=movingColumns=undefined;renderedSheet='';render();
}
function backToWorkbook():void{
  if(!commitDraft())return;
  referenceId=undefined;movingRows=movingColumns=undefined;
  const view=workbookView;workbookView=undefined;
  if(view&&book.sheets.some(s=>s.id===view.sheet)){sheetId=view.sheet;selected=view.selected;anchor=view.anchor;selectionKind=view.kind;selectionScope=view.scope;tableSelectionMode=view.tableMode??tableSelectionMode;tableSelectionTarget=view.target;}
  else{sheetId=book.sheets[0].id;selected={r:0,c:0};anchor={...selected};selectionKind='cells';selectionScope=undefined;tableSelectionTarget=undefined;extraSelections=[];}
  renderedSheet='';render();const grid=root.querySelector<HTMLElement>('#grid-scroll')!;if(view){grid.scrollTop=view.scroll;grid.scrollLeft=view.left;drawRowWindow?.();}
}
function referenceHost():ReferenceHost{return{
  book:()=>book,esc,mutate,dialog,askText,importSource:importReferenceSources,  open:(id,selection=[id])=>{selectedTabs.clear();for(const token of selection)selectedTabs.add(token);tabSelectionAnchor=id;openReferences(id);},
  bind:(source,selection=[source])=>{
    const target=workbookView;if(!target){flash('Select workbook cells before opening DD.');return;}
    const previous={referenceId,sheetId,selected:{...selected},anchor:{...anchor},selectionKind,scope:selectionScope,tableMode:tableSelectionMode,target:tableSelectionTarget},grid=root.querySelector<HTMLElement>('#grid-scroll'),scroll=grid?.scrollTop??0,left=grid?.scrollLeft??0;
    try{const formulas=selection.map(referenceFormula),ast:Ast=formulas.length===1?formulas[0]:{kind:'call',name:'VSTACK',args:formulas},keys=selection.map(s=>s.kind==='derived'?`ref:${s.id}`:`${s.table}:${s.column}`);referenceId=undefined;sheetId=target.sheet;selected={...target.selected};anchor={...target.anchor};selectionKind=target.kind;selectionScope=target.scope;tableSelectionMode=target.tableMode??tableSelectionMode;tableSelectionTarget=target.target;assignDropdown(ast,keys.length===1?keys[0]:JSON.stringify(keys));}
    catch(e){flash(e);}
    finally{referenceId=previous.referenceId;sheetId=previous.sheetId;selected=previous.selected;anchor=previous.anchor;selectionKind=previous.selectionKind;selectionScope=previous.scope;tableSelectionMode=previous.tableMode;tableSelectionTarget=previous.target;render();const grid=root.querySelector<HTMLElement>('#grid-scroll')!;grid.scrollTop=scroll;grid.scrollLeft=left;drawRowWindow?.();rememberView();}
  }
};}
function dropdownScope():{rows:string[];columns:string[]}{
  const s=sheet(),b=bounds(),owner=scopedSelectionTable(),cols=s.columns.filter((c,i)=>i>=b.c1&&i<=b.c2&&(!gridReference()||gridReference()!.columns.includes(c.id))&&(!owner||owner.columns.some(field=>field.column===c.id))).map(c=>c.id);
  let rows=s.rows.filter((r,i)=>i>=b.r1&&i<=b.r2&&(!gridReference()||gridReference()!.rows.includes(r.id))&&(!owner||r.id===owner.header||owner.rows.includes(r.id))).map(r=>r.id);
  if(selectionKind==='columns'){
    const candidates=allTables(book).filter(t=>t.sheet===s.id&&t.columns.some(c=>cols.includes(c.column))),t=owner??gridReference()?.table??candidates.find(t=>t.id===selectionTable)??(candidates.length===1?candidates[0]:undefined);
    if(candidates.length>1&&!t)throw Error('This column crosses multiple tables. Select a data cell in your intended table before selecting its column.');
    if(t)rows=t.rows;
  }
  rows=rows.filter(r=>!allTables(book).some(t=>t.sheet===s.id&&t.header===r&&t.columns.some(c=>cols.includes(c.column))));
  if(!rows.length||!cols.length)throw Error('Select a data cell or a column, not a table header.');
  return{rows,columns:cols};
}
function assignDropdown(ast:ReturnType<typeof compile>|undefined,remembered:string):boolean{
  try{const scope=dropdownScope();return mutate('Set dropdown source',()=>{
    clearValidations(new Set(scope.rows),new Set(scope.columns));
    if(ast)sheet().validations.push({id:uid(),sheet:sheetId,...scope,source:JSON.stringify(ast)});
    for(const c of scope.columns)book.pickerSources[`${sheetId}:${c}`]=remembered;
  });}catch(e){flash(e);return false;}
}
function openDropdownAssignment():void{
  if(referenceId&&!editableReference()){flash('Assign dropdowns to workbook cells, not a read-only generated list.');return;}
  try{
    const scope=dropdownScope(),s=sheet();
    const sources=(book.references??[]).filter(r=>!r.archived&&r.kind!=='conversions'&&r.kind!=='units');
    const rememberedFields=new Set(Object.values(book.pickerSources));
    const fields=allTables(book).filter(t=>!book.references?.some(r=>r.table===t.id)).flatMap(t=>t.columns.filter(c=>t.name.toLowerCase()==='ingredients'&&/^ingredients?$/i.test(c.name)||rememberedFields.has(`${t.id}:${c.id}`)).map(c=>({table:t,column:c})));
    const options:{value:string;label:string;displayLabel?:string;group?:string;ast?:Ast;error?:string}[]=[
      ...sources.map(r=>{const value=r.kind==='derived'?`ref:${r.id}`:`${r.table}:${r.column}`,displayLabel=referenceLabel(r),group=r.group;try{return{value,label:referenceCaption(r),displayLabel,group,ast:referenceFormula(r)};}catch(e){return{value,label:referenceCaption(r),displayLabel,group,error:String(e)};}}),
      ...fields.map(({table:t,column:c})=>({value:`${t.id}:${c.id}`,label:fields.filter(f=>f.table.id===t.id).length>1?`${t.name} / ${c.name}`:t.name,ast:{kind:'structured' as const,table:t.id,columns:[c.id],mode:'data' as const}}))
    ];
    const flattenSources=(ast:Ast,context:string,visited=new Set<string>()):Ast[]=>{
      if(ast.kind==='name'){
        if(visited.has(ast.id))throw Error('Circular dropdown source.');const next=new Set(visited);next.add(ast.id);const id=ast.id,named=book.names.find(n=>n.id===id);
        return named?flattenSources(named.formula,named.context,next):[ast];
      }
      if(ast.kind==='call'&&ast.name==='VSTACK'&&!ast.args.every(arg=>arg.kind==='literal'))return ast.args.flatMap(arg=>flattenSources(arg,context,new Set(visited)));
      if(ast.kind==='call'&&ast.name==='INDIRECT'&&ast.args[0]?.kind==='literal'&&typeof ast.args[0].value==='string')return flattenSources(compile(ast.args[0].value,book,context,scope.rows[0],scope.columns[0]),context,visited);
      return[ast];
    };
    const signature=(ast:Ast)=>JSON.stringify(ast,(_,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().filter(key=>key!=='implicit').map(key=>[key,value[key]])):value);
    const selectedSources=new Set<string>(),assigned=s.validations.filter(v=>v.rows.some(r=>scope.rows.includes(r))&&v.columns.some(c=>scope.columns.includes(c)));
    for(const v of assigned){
      if(v.values){const value=`current:${v.id}`;options.push({value,label:'Current custom source',ast:{kind:'call',name:'VSTACK',args:v.values.map(value=>({kind:'literal',value}))}});selectedSources.add(value);continue;}
      const ast=v.source.startsWith('{')?JSON.parse(v.source) as Ast:compile(v.source,book,v.sheet,scope.rows[0],scope.columns[0]);
      for(const part of flattenSources(ast,v.sheet)){
        if(validationReference(book,part,s.id)?.kind==='units')continue;
        const match=signature(part),option=options.find(o=>o.ast&&flattenSources(o.ast,s.id).some(part=>signature(part)===match));
        if(option)selectedSources.add(option.value);
        else{const value=`current:${v.id}:${options.length}`;options.push({value,label:'Current custom source',ast:part});selectedSources.add(value);}
      }
    }
    dialog('Dropdowns for selection',`${sourcePickerControlsHtml}<form>${sourcePickerBodyHtml}<div class="dropdown-assignment-footer"><button type="button" id="no-dropdown">No dropdown</button><span id="dropdown-selected-count" role="status"></span><button class="primary">Apply dropdown</button></div><p id="dropdown-assignment-error" class="dropdown-source-error" role="alert" hidden></p></form>`,d=>{
      d.classList.add('dropdown-assignment');
      const cards=d.querySelector<HTMLElement>('#dropdown-source-cards')!,previews=new Map<string,{choices:string[];error?:string}>();
      let observer:IntersectionObserver|undefined;
      d.addEventListener('close',()=>observer?.disconnect(),{once:true});
      const sync=()=>{cards.querySelectorAll<HTMLInputElement>('input').forEach(input=>input.checked=selectedSources.has(input.value));d.querySelector('#dropdown-selected-count')!.textContent=`${selectedSources.size} selected`;d.querySelector('#no-dropdown')!.setAttribute('aria-pressed',String(!selectedSources.size));};
      const setView=(grid:boolean,query:string,page:SourcePage)=>{
        observer?.disconnect();
        cards.replaceChildren();
        const visible=options.filter(o=>o.label.toLowerCase().includes(query)),ordered:typeof options=[],groups=new Map<string,typeof options>(),seen=new Set<string>();
        for(const option of visible)if(option.group){const key=option.group.toLowerCase();let entries=groups.get(key);if(!entries)groups.set(key,entries=[]);entries.push(option);}
        for(const option of visible)if(!option.group)ordered.push(option);else if(!seen.has(option.group.toLowerCase())){seen.add(option.group.toLowerCase());ordered.push(...groups.get(option.group.toLowerCase())!);}
        const hydrate=(card:HTMLElement,check:HTMLInputElement,option:typeof options[number])=>{
          if(!previews.has(option.value))try{
            if(option.error||!option.ast)throw Error(option.error??'This source is unavailable.');
            const preview=validationChoices(book,{id:'preview',rows:scope.rows,columns:scope.columns,sheet:s.id,source:JSON.stringify(option.ast)},scope.rows[0],scope.columns[0],engine).choices.slice(0,4);
            previews.set(option.value,{choices:preview.map(c=>c.value===''?'(Blank)':c.value===' '?'(Space)':c.value)});
          }catch(e){previews.set(option.value,{choices:[],error:String(e)});}
          const preview=previews.get(option.value)!;card.querySelector('[data-source-preview]')?.remove();
          if(preview.error){check.disabled=!selectedSources.has(option.value);check.dataset.unavailable='true';const error=document.createElement('span');error.className='dropdown-source-error';error.textContent=preview.error;error.dataset.sourcePreview='';card.append(error);}
          else if(grid){const list=document.createElement('ul');list.dataset.sourcePreview='';for(const value of preview.choices.length?preview.choices:['No available options']){const item=document.createElement('li');item.textContent=value;list.append(item);}card.append(list);}
          else{const values=document.createElement('span');values.className='dropdown-source-row-preview';values.dataset.sourcePreview='';values.textContent=preview.choices.join(' · ')||'No available options';card.append(values);}
          card.removeAttribute('aria-busy');
        };
        const waiting=new Map<Element,()=>void>();
        observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){waiting.get(entry.target)?.();waiting.delete(entry.target);observer!.unobserve(entry.target);}},{root:cards,rootMargin:'100px'});
        let group='';
        for(const option of page(ordered)){
          if(!grid&&option.group&&option.group!==group){const heading=document.createElement('div');heading.className='dropdown-source-group';heading.textContent=option.group;cards.append(heading);}group=option.group??'';
          const card=document.createElement('label');card.className=grid?'dropdown-source-card':'dropdown-source-row';const check=document.createElement('input');check.type='checkbox';check.value=option.value;check.checked=selectedSources.has(option.value);check.setAttribute('aria-label',option.label);
          const title=document.createElement('strong');title.textContent=grid?option.label:option.displayLabel??option.label;card.append(check,title);
          check.onchange=()=>{if(check.checked)selectedSources.add(option.value);else selectedSources.delete(option.value);if(check.dataset.unavailable)check.disabled=!check.checked;sync();};cards.append(card);
          if(visible.length<=10||previews.has(option.value))hydrate(card,check,option);
          else{card.setAttribute('aria-busy','true');const pending=document.createElement('span');pending.dataset.sourcePreview='';pending.className='dropdown-source-row-preview';pending.textContent='Loading preview…';card.append(pending);waiting.set(card,()=>hydrate(card,check,option));observer.observe(card);}
        }
        if(!visible.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='No matching sources';cards.append(empty);}sync();
      };
      d.querySelector<HTMLButtonElement>('#no-dropdown')!.onclick=()=>{selectedSources.clear();sync();};
      mountSourcePicker(d,{grid:dropdownAssignmentGrid,changeView:grid=>{dropdownAssignmentGrid=grid;},render:setView});
      d.querySelector('form')!.onsubmit=e=>{
        e.preventDefault();
        try{
          const chosen=options.filter(o=>selectedSources.has(o.value)),args=chosen.map(o=>{if(!o.ast)throw Error(o.error??'Choose an available source.');validationChoices(book,{id:'assignment',rows:scope.rows,columns:scope.columns,sheet:s.id,source:JSON.stringify(o.ast)},scope.rows[0],scope.columns[0],engine);return o.ast;});
          const ast:Ast|undefined=args.length>1?{kind:'call',name:'VSTACK',args}:args[0];if(assignDropdown(ast,chosen[0]?.value??'manual'))d.close();
        }catch(error){const message=d.querySelector<HTMLElement>('#dropdown-assignment-error')!;message.textContent=String(error);message.hidden=false;flash(error);}
      };
    });
  }catch(e){flash(e);}
}
function selectedReferenceRows():string[]{
  const view=gridReference(),b=bounds();if(!view?.table)throw Error('No editable source is available.');
  const ids=selectedAxisIndices('row').map(i=>sheet().rows[i]).filter(r=>view.rows.includes(r.id)).map(r=>r.id);
  if(ids.includes(view.table.header)||!ids.length)throw Error('Select option rows, not the list header.');
  return ids;
}
function dropRows(ids:string[],boundary:number):void{
  if(!sheetAxisSelectionAllowed('Moving rows'))return;
  if(!editableReference()){flash('Edit the live list source instead.');return;}
  const owner=scopedSelectionTable();if(owner){runTableEdit(owner.id,'row',{kind:'move',ids,boundary:projectedBoundary(owner.id,'row',boundary)},'Move table rows');return;}
  movingRows=undefined;extraSelections=[];mutate('Move rows',()=>{
    protectMasterRowDates();
    const scope=gridReference()?.table,group=moveTargetGroups(sheet(),'row',ids,boundary,scope).filter(g=>g.collapsed).sort((a,b)=>a.members.length-b.members.length)[0];
    const at=group?moveIntoGroup(book,sheet(),'row',ids,group.id,scope):moveRows(book,sheet(),ids,boundary,scope);
    selected={r:at+ids.length-1,c:sheet().columns.length-1};anchor={r:at,c:0};selectionKind='rows';renderedTarget=`${sheetId}:${selected.r}`;scrollTarget=undefined;
  });
}
function paintMoving():void{
  const s=sheet(),owner=scopedSelectionTable(),rows=owner?new Set([owner.header,...owner.rows]):undefined,columns=owner?new Set(owner.columns.map(field=>field.column)):undefined;
  root.querySelectorAll<HTMLElement>('td[data-r]').forEach(el=>{
    const row=s.rows[Number(el.dataset.r)]?.id,column=s.columns[Number(el.dataset.c)]?.id;
    const inScope=!rows||!columns||rows.has(row)&&columns.has(column);
    el.classList.toggle('moving',inScope&&(!!movingRows?.includes(row)||!!movingColumns?.includes(column)));
  });
  root.querySelectorAll<HTMLElement>('[data-col]').forEach(el=>el.classList.toggle('moving',!!movingColumns?.includes(s.columns[Number(el.dataset.col)]?.id)));
  root.querySelectorAll<HTMLElement>('[data-row-select]').forEach(el=>el.classList.toggle('moving',!!movingRows?.includes(s.rows[Number(el.dataset.rowSelect)]?.id)));
  root.querySelector('.grid')?.classList.toggle('rearranging',!!movingRows||!!movingColumns);
  if(!movingRows&&!movingColumns)clearMovePreview();else paintMovePreview();
}
function clearMovePreview():void{
  cancelAnimationFrame(movePaintFrame);movePaintFrame=0;
  movePreview=undefined;boundaryPreview=undefined;root.querySelector('.move-drop-guide')?.remove();
  edgeMoveGroups=undefined;
  root.querySelectorAll<HTMLElement>('.group-drop-target').forEach(el=>{el.classList.remove('group-drop-target');delete el.dataset.dropGroup;});
  root.querySelectorAll('.group-context-outline,.group-summary-drop-outline').forEach(el=>el.remove());
}
function mountMoveAutoScroll(grid:HTMLElement):()=>void{
  const controller=new AbortController(),options={capture:true,signal:controller.signal};
  let frame=0,axis:Group['axis']|undefined,x=0,y=0,previous=0;
  const stop=()=>{cancelAnimationFrame(frame);frame=0;axis=undefined;previous=0;};
  const velocity=()=>{
    const bounds=grid.getBoundingClientRect();
    if(x<bounds.left||x>bounds.right||y<bounds.top||y>bounds.bottom)return 0;
    const position=axis==='row'?y:x,min=axis==='row'?bounds.top:bounds.left,max=axis==='row'?bounds.bottom:bounds.right;
    const band=Math.min(48,(max-min)/3);
    return position<min+band?-24*Math.min(1,(min+band-position)/band):position>max-band?24*Math.min(1,(position-max+band)/band):0;
  };
  const preview=()=>{
    if(!axis)return;
    const target=document.elementFromPoint(x,y);if(!target||!grid.contains(target))return;
    const group=moveGroupAt(target,axis,x,y);if(group){showGroupMovePreview(axis,group);return;}
    const header=target.closest<HTMLElement>(axis==='row'?'[data-row-select]':'th[data-col]');
    const cell=target.closest<HTMLElement>('td[data-r][data-c]'),element=header??cell;if(!element)return;
    const rect=element.getBoundingClientRect(),index=Number(axis==='row'?header?.dataset.rowSelect??cell!.dataset.r:header?.dataset.col??cell!.dataset.c);
    const after=axis==='row'?y>=rect.top+rect.height/2:x>=rect.left+rect.width/2;
    showMovePreview(axis,index+Number(after),index,after);
  };
  const tick=(now:number)=>{
    frame=0;
    if(!grid.isConnected||!axis||!(axis==='row'?movingRows:movingColumns)){stop();return;}
    const speed=velocity();if(!speed){previous=0;return;}
    const elapsed=previous?Math.min(50,now-previous):1000/60;previous=now;
    const before=axis==='row'?grid.scrollTop:grid.scrollLeft;
    if(axis==='row')grid.scrollTop+=speed*elapsed/(1000/60);else grid.scrollLeft+=speed*elapsed/(1000/60);
    const after=axis==='row'?grid.scrollTop:grid.scrollLeft;
    preview();
    if(after!==before)frame=requestAnimationFrame(tick);else previous=0;
  };
  document.addEventListener('dragover',event=>{
    const next=event.dataTransfer?.types.includes('application/x-fnt-rows')?'row':event.dataTransfer?.types.includes('application/x-fnt-columns')?'column':undefined;
    if(!next){stop();return;}axis=next;x=event.clientX;y=event.clientY;
    if(!velocity()){cancelAnimationFrame(frame);frame=0;previous=0;return;}
    event.preventDefault();if(!frame)frame=requestAnimationFrame(tick);
  },options);
  for(const event of ['drop','dragend'])document.addEventListener(event,stop,options);
  for(const type of ['keydown','keyup'] as const)document.addEventListener(type,event=>{if(event.key==='Escape')stop();},options);
  document.addEventListener('pointercancel',stop,options);
  window.addEventListener('blur',stop,{signal:controller.signal});
  return()=>{stop();controller.abort();};
}
function bindMoveBoundaryPreview(el:HTMLElement,axis:'row'|'column',boundary:number,index:number,after:boolean):void{
  const show=()=>showMovePreview(axis,boundary,index,after);
  el.onpointerenter=show;el.onfocus=show;
}
function showMovePreview(axis:'row'|'column',boundary:number,index:number,after:boolean):void{
  edgeMoveGroups=undefined;
  const ids=axis==='row'?movingRows:movingColumns;if(!ids)return;
  if(boundaryPreview?.axis===axis&&boundaryPreview.ids===ids&&boundaryPreview.generation===generation&&boundaryPreview.boundary===boundary&&boundaryPreview.index===index&&boundaryPreview.after===after){scheduleMovePaint();return;}
  boundaryPreview={axis,boundary,index,after,generation,ids};
  try{
    const group=moveTargetGroups(sheet(),axis,ids,boundary,axis==='row'?gridReference()?.table:undefined).filter(g=>g.collapsed).sort((a,b)=>a.members.length-b.members.length)[0];
    if(group){showGroupMovePreview(axis,group.id);return;}
  }catch(error){clearMovePreview();flash(error);return;}
  movePreview={axis,boundary,index,after};scheduleMovePaint();
}
function scheduleMovePaint():void{
  if(!movePaintFrame)movePaintFrame=requestAnimationFrame(()=>{movePaintFrame=0;paintMovePreview();});
}
function moveGroupAt(element:Element,axis:'row'|'column',x:number,y:number):string|undefined{
  edgeMoveGroups=undefined;
  if(element.closest('[data-move-row],[data-move-column],[data-insert-row],[data-insert-column]'))return;
  const s=sheet(),button=element.closest<HTMLElement>('.group-control[data-group-id]');
  if(button&&s.groups.some(g=>g.id===button.dataset.groupId&&g.axis===axis&&(g.kind==='summary'||g.collapsed)))return button.dataset.groupId;
  const grid=root.querySelector<HTMLElement>('#grid-scroll');if(!grid)return;
  const header=element.closest<HTMLElement>(axis==='row'?'[data-row-select]':'thead [data-col]');
  const cell=element.closest<HTMLElement>('td[data-r][data-c]')??(header?grid.querySelector<HTMLElement>(axis==='row'?`td[data-r="${header.dataset.rowSelect}"][data-c="${grid.dataset.firstColumn}"]`:`tbody td[data-c="${header.dataset.col}"]`):null);if(!cell)return;
  const rect=(header??cell).getBoundingClientRect(),fraction=axis==='row'?(y-rect.top)/rect.height:(x-rect.left)/rect.width;
  const items=axis==='row'?s.rows:s.columns,index=Number(axis==='row'?cell.dataset.r:cell.dataset.c);
  if(fraction>.75){
    const moving=new Set(axis==='row'?movingRows:movingColumns),scope=scopedSelectionTable()?.id;
    const groups=moveEdgeTargets(axis,index).filter(group=>
      (!scope||group.table===scope)&&groupContainsCell(book,s,group,s.rows[Number(cell.dataset.r)].id,s.columns[Number(cell.dataset.c)].id)&&
      !(group.kind==='summary'&&moving.has(group.members[0]))&&
      ![...(group.kind==='summary'?[group.members[0]]:[]),...outlineMembers(group,s.groups)].every(id=>moving.has(id))
    ).sort((a,b)=>a.members.length-b.members.length);
    if(groups.length){edgeMoveGroups=groups.map(group=>group.id);return groups[0].id;}
  }
  if(fraction<.25||fraction>.75)return;
  return s.groups.filter(g=>{
    if(g.axis!==axis||g.kind!=='summary'&&!g.collapsed||(g.kind==='summary'?g.members[0]:items.find(item=>g.members.includes(item.id))?.id)!==items[index]?.id)return false;
    if(g.table){
      const owner=allTables(book).find(table=>table.id===g.table&&table.sheet===s.id);if(!owner)return false;
      return axis==='row'?owner.columns.some(field=>field.column===s.columns[Number(cell.dataset.c)].id):owner.header===s.rows[Number(cell.dataset.r)].id;
    }
    return axis==='row'?cell.dataset.c===grid.dataset.firstColumn:cell.dataset.r===grid.dataset.firstRow;
  }).sort((a,b)=>a.members.length-b.members.length)[0]?.id;
}
function moveEdgeTargets(axis:Group['axis'],index:number):Group[]{
  if(!groupEdgeTargets){
    groupEdgeTargets=new Map();const s=sheet();
    for(const axis of ['row','column'] as const){
      const items=axis==='row'?s.rows:s.columns,visible=axis==='row'?navigationRows:navigationColumns,positions=new Map(visible.map(index=>[items[index].id,index])),indices=new Map(items.map((item,index)=>[item.id,index])),tables=new Map<string,Map<string,number>>(),targets=new Map<number,Group[]>();
      for(const group of s.groups.filter(group=>group.axis===axis)){
        let lookup=positions;
        if(group.table){
          let mapped=tables.get(group.table);
          if(!mapped){mapped=new Map();for(const index of visible){const source=groupProjection?.axis(group.table,axis,items[index].id);if(source)mapped.set(source,indices.get(source)!);}tables.set(group.table,mapped);}
          lookup=mapped;
        }
        let last=-1;for(const id of [...(group.kind==='summary'?[group.members[0]]:[]),...outlineMembers(group,s.groups)])last=Math.max(last,lookup.get(id)??-1);
        if(last>=0){const groups=targets.get(last)??[];groups.push(group);targets.set(last,groups);}
      }
      groupEdgeTargets.set(axis,targets);
    }
  }
  return groupEdgeTargets.get(axis)?.get(index)??[];
}
function showGroupMovePreview(axis:'row'|'column',groupId:string):void{
  const ids=axis==='row'?movingRows:movingColumns;if(!ids)return;
  if(movePreview?.axis===axis&&movePreview.groupId===groupId&&previewGeneration===generation){scheduleMovePaint();return;}
  previewGeneration=generation;
  try{
    const scope=groupMoveOwner(axis,ids,groupId);
    const target=groupMoveTarget(scope?{...sheet(),groups:sheet().groups.filter(group=>group.table===scope.id)}:sheet(),axis,ids,groupId,scope??(axis==='row'?gridReference()?.table:undefined));movePreview={axis,groupId,boundary:target.boundary,index:0,after:false};scheduleMovePaint();
  }
  catch(error){clearMovePreview();flash(error);}
}
function groupMoveOwner(axis:'row'|'column',ids:string[],groupId:string){
  const destination=sheet().groups.find(group=>group.id===groupId&&group.axis===axis),selectedOwner=scopedSelectionTable();
  if(!destination)throw Error('The destination group is no longer available.');
  if(selectedOwner&&destination.table!==selectedOwner.id)throw Error('Move members within the selected table. Other table and sheet groups remain separate.');
  const owner=selectedOwner??allTables(book).find(table=>table.id===destination.table);
  if(owner&&ids.some(id=>!(axis==='row'?owner.rows:owner.columns.map(field=>field.column)).includes(id)))throw Error('Select only members of the destination table.');
  if(owner&&!selectedOwner&&ids.some(id=>groupProjection?.axis(owner.id,axis,id)!==id))throw Error('Sheet axes and displayed table members differ because this table is compacted. Turn on Table selection to move its visible records or fields.');
  return owner;
}
function dropIntoGroup(axis:'row'|'column',ids:string[],groupId:string):void{
  if(edgeMoveGroups&&edgeMoveGroups.length>1&&edgeMoveGroups.includes(groupId)){
    const groups=edgeMoveGroups.map(id=>sheet().groups.find(group=>group.id===id)!).filter(Boolean);edgeMoveGroups=undefined;
    const d=dialog('Append inside which group?',`<div class="menu">${groups.map(group=>{
      const s=sheet(),owner=group.table?allTables(book).find(t=>t.id===group.table):undefined;
      const r=axis==='row'?s.rows.findIndex(row=>row.id===group.members[0]):s.rows.findIndex(row=>row.id===(owner?.header??s.rows[0].id));
      const c=axis==='column'?s.columns.findIndex(column=>column.id===group.members[0]):s.columns.findIndex(column=>column.id===(owner?.columns[0]?.column??s.columns[0].id));
      return`<button type="button" data-append-group="${esc(group.id)}">${esc(cellText(getCell(s,s.rows[r].id,s.columns[c].id),s,r,c)||'(blank)')}<small>${esc(owner?.name??'Sheet group')}</small></button>`;
    }).join('')}</div>`);
    d.classList.add('popover');const heading=d.querySelector('.dialog-title')!;heading.outerHTML=`<h2 class="dialog-title">Append inside which group?</h2>`;
    let committed=false;d.addEventListener('close',()=>{if(!committed){movingRows=movingColumns=undefined;clearMovePreview();paintMoving();}});
    d.querySelectorAll<HTMLElement>('[data-append-group]').forEach(button=>{
      const preview=()=>{if(axis==='row'){movingRows=ids;movingColumns=undefined;}else{movingColumns=ids;movingRows=undefined;}showGroupMovePreview(axis,button.dataset.appendGroup!);};
      button.onpointerenter=preview;button.onfocus=preview;
      button.onclick=()=>{committed=true;d.close();edgeMoveGroups=undefined;dropIntoGroup(axis,ids,button.dataset.appendGroup!);};
    });return;
  }
  if(!sheetAxisSelectionAllowed('Moving sheet axes'))return;
  if(!editableReference()){flash('Edit the live list source instead.');return;}
  let owner:ReturnType<typeof scopedSelectionTable>;
  try{owner=groupMoveOwner(axis,ids,groupId);}catch(error){movingRows=movingColumns=undefined;clearMovePreview();paintMoving();flash(error);return;}
  if(owner){
    try{
      const target=groupMoveTarget({...sheet(),groups:sheet().groups.filter(group=>group.table===owner.id)},axis,ids,groupId,owner);
      runTableEdit(owner.id,axis,{kind:'move',ids,boundary:target.boundary,group:groupId},'Move table members into group');
    }catch(error){flash(error);}return;
  }
  movingRows=movingColumns=undefined;extraSelections=[];clearMovePreview();
  mutate(`Move ${axis==='row'?'rows':'columns'} into group`,()=>{
    if(axis==='row')protectMasterRowDates();
    const at=moveIntoGroup(book,sheet(),axis,ids,groupId,axis==='row'?gridReference()?.table:undefined);
    if(axis==='row')selected.r=at;else selected.c=at;
    anchor={...selected};selectionKind=axis==='row'?'rows':'columns';renderedTarget=`${sheetId}:${selected.r}`;scrollTarget=undefined;
  });
}
function paintMovePreview():void{
  const target=movePreview,grid=root.querySelector<HTMLElement>('#grid-scroll'),table=grid?.querySelector<HTMLElement>('.grid');
  if(!target||!grid||!table)return;
  const ids=target.axis==='row'?movingRows:movingColumns;if(!ids)return;
  if(target.groupId){
    grid.querySelector('.move-drop-guide')?.remove();
    grid.querySelectorAll('.group-context-outline,.group-summary-drop-outline').forEach(el=>el.remove());
    grid.querySelectorAll<HTMLElement>('.group-drop-target').forEach(el=>{el.classList.remove('group-drop-target');delete el.dataset.dropGroup;});
    const s=sheet(),group=s.groups.find(g=>g.id===target.groupId&&g.axis===target.axis);if(!group)return;
    highlightMoveGroup(grid,table,target.axis,group);return;
  }
  const host=target.axis==='row'?table.querySelector<HTMLElement>(`[data-row-select="${target.index}"]`):target.index<0?table.querySelector<HTMLElement>('.corner'):table.querySelector<HTMLElement>(`thead [data-col="${target.index}"]`);
  grid.querySelector('.move-drop-guide')?.remove();
  grid.querySelectorAll('.group-context-outline,.group-summary-drop-outline').forEach(el=>el.remove());
  grid.querySelectorAll<HTMLElement>('.group-drop-target').forEach(el=>{el.classList.remove('group-drop-target');delete el.dataset.dropGroup;});
  if(!host)return;
  const rect=host.getBoundingClientRect(),view=grid.getBoundingClientRect(),box=table.getBoundingClientRect(),guide=document.createElement('div');
  guide.className='move-drop-guide';guide.dataset.axis=target.axis;guide.setAttribute('aria-hidden','true');
  const x=(target.axis==='column'?(target.after?rect.right:rect.left):box.left)-view.left+grid.scrollLeft-grid.clientLeft;
  const y=(target.axis==='row'?(target.after?rect.bottom:rect.top):box.top)-view.top+grid.scrollTop-grid.clientTop;
  Object.assign(guide.style,{left:x+'px',top:y+'px',width:(target.axis==='row'?box.width:2)+'px',height:(target.axis==='column'?box.height:2)+'px'});
  grid.append(guide);
  try{
    const group=moveTargetGroups(sheet(),target.axis,ids,target.boundary,target.axis==='row'?gridReference()?.table:undefined).sort((a,b)=>a.members.length-b.members.length)[0];
    if(group){highlightMoveGroup(grid,table,target.axis,group);if(group.collapsed)guide.remove();}
  }catch(error){clearMovePreview();flash(error);}
}
function highlightMoveGroup(grid:HTMLElement,table:HTMLElement,axis:'row'|'column',group:Group):void{
  const s=sheet(),items=axis==='row'?s.rows:s.columns,id=group.kind==='summary'?group.members[0]:items.find(item=>group.members.includes(item.id))?.id,at=items.findIndex(item=>item.id===id);
  let row=axis==='row'?at:Number(grid.dataset.firstRow),column=axis==='column'?at:Number(grid.dataset.firstColumn);
  if(group.table){
    const owner=allTables(book).find(table=>table.id===group.table&&table.sheet===s.id);if(!owner)return;
    const host=table.querySelector<HTMLElement>(`.group-control[data-group-id="${group.id}"]`)?.closest<HTMLElement>('td[data-r][data-c]');
    if(host){row=Number(host.dataset.r);column=Number(host.dataset.c);}
    else if(axis==='row')column=s.columns.findIndex(column=>owner.columns.some(field=>field.column===column.id));
    else row=s.rows.findIndex(row=>row.id===owner.header);
  }
  if(group.kind!=='summary'){
    const hint=table.querySelector<HTMLElement>(`.group-control[data-group-id="${group.id}"]`);
    if(axis==='row'&&!table.querySelector(`[data-row-select="${row}"]`)){const host=hint?.closest<HTMLElement>('tr[data-row]');if(host)row=Number(host.dataset.row);}
    if(axis==='column'&&!table.querySelector(`thead [data-col="${column}"]`)){const host=hint?.closest<HTMLElement>('thead [data-col]');column=host?Number(host.dataset.col):Number(grid.dataset.firstColumn);}
  }
  const cell=grid.querySelector<HTMLElement>(`td[data-r="${row}"][data-c="${column}"]`);
  if(cell){cell.classList.add('group-drop-target');cell.dataset.dropGroup=group.id;}
  const owner=group.table?allTables(book).find(t=>t.id===group.table&&t.sheet===s.id):undefined;
  const members=new Set([...(group.kind==='summary'?[group.members[0]]:[]),...outlineMembers(group,s.groups)]),ownerRows=owner?new Set([owner.header,...owner.rows]):undefined,ownerColumns=owner?new Set(owner.columns.map(field=>field.column)):undefined;
  const context:HTMLElement[]=[],summary:HTMLElement[]=[];
  for(const el of table.querySelectorAll<HTMLElement>('td[data-r][data-c]')){
    const displayRow=s.rows[Number(el.dataset.r)]?.id,displayColumn=s.columns[Number(el.dataset.c)]?.id;if(!displayRow||!displayColumn)continue;
    const source={row:displayRow,column:displayColumn};
    if(ownerRows&&!ownerRows.has(source.row)||ownerColumns&&!ownerColumns.has(source.column))continue;
    if(members.has(axis==='row'?source.row:source.column))context.push(el);
    if(group.kind==='summary'&&(axis==='row'?Number(el.dataset.r)===row:Number(el.dataset.c)===column))summary.push(el);
  }
  const outline=(cells:HTMLElement[],className:string)=>{
    if(!cells.length)return;
    const rects=cells.map(el=>el.getBoundingClientRect()),view=grid.getBoundingClientRect(),left=Math.min(...rects.map(r=>r.left)),top=Math.min(...rects.map(r=>r.top)),right=Math.max(...rects.map(r=>r.right)),bottom=Math.max(...rects.map(r=>r.bottom)),el=document.createElement('div');
    el.className=className;el.dataset.groupId=group.id;el.dataset.axis=axis;el.setAttribute('aria-hidden','true');
    Object.assign(el.style,{left:left-view.left+grid.scrollLeft-grid.clientLeft+'px',top:top-view.top+grid.scrollTop-grid.clientTop+'px',width:right-left+'px',height:bottom-top+'px'});
    grid.append(el);
  };
  outline(context,'group-context-outline');
  if(movePreview?.groupId&&group.kind==='summary')outline(summary,'group-summary-drop-outline');
}
function insertDimensions(axis:'row'|'column',boundary:number,requestedCount?:number):void{
  if(!referenceId&&(selectionScope||extraSelections.some(area=>area.table)))throw Error('Insertion changes whole sheet axes. Turn off Table selection and select sheet headers first.');
  const s=sheet(),b=bounds(),view=gridReference();
  const count=requestedCount??(axis==='row'&&selectionMode()==='rows'?selectedAxisIndices('row').filter(i=>!view||view.rows.includes(s.rows[i].id)).length:axis==='column'&&selectionMode()==='columns'?selectedAxisIndices('column').filter(i=>!view||view.columns.includes(s.columns[i].id)).length:1);
  extraSelections=[];
  if(axis==='column'){
    for(let i=0;i<count;i++)insertColumn(book,s,boundary+i,view?.table);
    if(count>1){anchor={r:0,c:boundary};selected={r:s.rows.length-1,c:boundary+count-1};selectionKind='columns';}
    else{selected.c=boundary;anchor={...selected};selectionKind='cells';}
  }else{
    const at=view?.table?Math.max(boundary,s.rows.findIndex(r=>r.id===view.table!.header)+1):boundary;
    let table=view?.table??tableAt(book,s.id,s.rows[Math.max(0,at-1)]?.id,s.columns[selected.c].id)??tableAt(book,s.id,s.rows[at]?.id,s.columns[selected.c].id);
    if(!view&&table?.header===s.rows[at]?.id)table=undefined;
    if(view)for(let i=0;i<count;i++)addRow(book,s,at+i,table);
    else insertSheetRows(book,s,at,count,table);
    selected.r=at+count-1;anchor={...selected};
    if(count>1){anchor={r:at,c:0};selected.c=s.columns.length-1;selectionKind='rows';}else selectionKind='cells';
    page=Math.floor(at/60);
  }
  renderedTarget=`${sheetId}:${selected.r}`;
}
  function resizeAxisAllowed(axis:'row'|'column',index:number):boolean{
    if(!tableSelectionMode||!projectedHeaderTables(sheet(),allTables(book),axis,index).length)return true;
    flash(`A ${axis==='row'?'row height':'column width'} is shared across the sheet. Turn off Table selection to resize it.`);return false;
  }
  function bindResizeControls():void{
    root.querySelectorAll<HTMLElement>('[data-resize-column],[data-resize-row]').forEach(el=>{
      const axis=el.dataset.resizeColumn!==undefined?'column':'row',index=Number(el.dataset.resizeColumn??el.dataset.resizeRow);
      el.onpointerdown=e=>{
        e.stopPropagation();if(e.button!==0||busy||!editableReference()||!commitDraft()||!resizeAxisAllowed(axis,index))return;
        const s=sheet(),id=axis==='column'?s.columns[index].id:s.rows[index].id;
        const size=axis==='column'?s.columns[index].width??145:el.closest('tr')!.getBoundingClientRect().height;
        resizing={axis,id,sheet:s.id,start:size,size,position:axis==='column'?e.clientX:e.clientY,pointer:e.pointerId,capture:el};el.setPointerCapture(e.pointerId);
      };
      el.ondblclick=e=>{e.preventDefault();e.stopPropagation();if(!busy&&editableReference()&&commitDraft())autoFit(axis,index);};
      el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!busy&&editableReference()&&commitDraft())autoFit(axis,index);}};
    });
  }
  function finishResize(commit:boolean):void{
    cancelAnimationFrame(resizePaintFrame);resizePaintFrame=0;
    const resize=resizing;if(!resize)return;resizing=undefined;
    if(resize.capture.hasPointerCapture(resize.pointer))resize.capture.releasePointerCapture(resize.pointer);
    if(resize.start===resize.size)return;
    if(!commit){render();return;}
    const s=allSheets(book).find(s=>s.id===resize.sheet)!;
    mutateMetadata(`Resize ${resize.axis}`,()=>{
      if(resize.axis==='column'){s.columns.find(c=>c.id===resize.id)!.width=resize.size;measuredRowHeights.clear();}
      else{s.rows.find(r=>r.id===resize.id)!.height=resize.size*3/4;measuredRowHeights.delete(resize.id);}
      renderedTarget=`${sheetId}:${selected.r}`;
    },[[...sheetPath(s),resize.axis==='column'?'columns':'rows',(resize.axis==='column'?s.columns:s.rows).findIndex(item=>item.id===resize.id),resize.axis==='column'?'width':'height']]);
  }
  root.addEventListener('pointermove',e=>{
    const resize=resizing;if(!resize||resize.pointer!==e.pointerId)return;e.preventDefault();
    resize.size=Math.max(resize.axis==='column'?24:20,Math.round(resize.start+(resize.axis==='column'?e.clientX:e.clientY)-resize.position));
    if(!resizePaintFrame)resizePaintFrame=requestAnimationFrame(()=>{resizePaintFrame=0;paintResize();});
  });
  function paintResize():void{
    const resize=resizing;if(!resize)return;
    const s=sheet(),at=resize.axis==='column'?s.columns.findIndex(c=>c.id===resize.id):s.rows.findIndex(r=>r.id===resize.id);
    if(resize.axis==='row'){
      const row=root.querySelector<HTMLElement>(`tr[data-row="${at}"]`);row?.style.setProperty('--row-height',resize.size+'px');
    }else{
      try{
        if(!paintGridColumnResize)throw Error('The grid is not ready to resize this column.');
        paintGridColumnResize(resize.id,resize.size);
      }catch(error){finishResize(false);flash(error);}
    }
  }
  root.addEventListener('pointerup',e=>{if(resizing?.pointer===e.pointerId)finishResize(true);});
  root.addEventListener('pointercancel',e=>{if(resizing?.pointer===e.pointerId)finishResize(false);});
  function autoFit(axis:'column'|'row',index:number):void{
    if(!resizeAxisAllowed(axis,index))return;
    const s=sheet(),view=gridReference(),sample=root.querySelector<HTMLElement>('td[data-r]:not(.table-header)')??root.querySelector<HTMLElement>('td[data-r]'),style=sample?getComputedStyle(sample):getComputedStyle(root),canvas=document.createElement('canvas'),context=canvas.getContext('2d');
    if(!context){flash('This browser cannot measure text for auto-fit.');return;}
    engine.beginPass();
    const font=(cell:Cell,header:boolean)=>`${cell.format?.italic?'italic ':''}${cell.format?.bold?'700':header?'600':'400'} ${style.fontSize} ${style.fontFamily}`;
    const memberships=tableGroupMembership(book,s),tables=memberships.map(entry=>entry.owner),tree=s.outlineView?.tree??true;
    const sheetLayouts=constantSummaryRowLayout(s.groups.filter(group=>!group.table),s.rows.map(row=>row.id),tree);
    const tableLayouts=new Map(tables.map(table=>[table.id,{
      column:navigationColumns.map(index=>s.columns[index].id).find(column=>table.columns.some(field=>field.column===column)&&groupProjection?.display(table.header,column)),
      rows:constantSummaryRowLayout(s.groups.filter(group=>group.table===table.id),[table.header,...table.rows],tree)
    }]));
    const contentInset=(row:string,column:string)=>{
      const owner=memberships.find(entry=>entry.rows.has(row)&&entry.columns.has(column))?.owner,layout=owner&&tableLayouts.get(owner.id);
      return(column===s.columns[navigationColumns[0]]?.id?sheetLayouts.get(row)?.inset??0:0)
        +(layout?.column===column?layout.rows.get(row)?.inset??0:0)
        +(row===s.rows[navigationRows[0]]?.id?s.groups.filter(group=>!group.table&&group.axis==='column'&&group.kind==='summary'&&group.members[0]===column).length*24:0)
        +(row===s.rows[navigationRows[0]]?.id&&column===s.columns[navigationColumns[0]]?.id&&s.groups.some(group=>group.kind==='summary')?24:0);
    };
    let size=axis==='column'?24:33;
    const widths=new Map<string,number>(),probes:HTMLElement[]=[];
    const measure=document.createElement('div');measure.style.cssText='position:fixed;left:-100000px;top:0;visibility:hidden;box-sizing:border-box;padding:6px 10px;border:1px solid transparent;overflow-wrap:anywhere;';
    document.body.append(measure);
    try{
      const visibleRows=view&&new Set(view.rows),visibleColumns=view&&new Set(view.columns);
      const rows=axis==='row'?[index]:s.rows.map((r,i)=>!visibleRows||visibleRows.has(r.id)?i:-1).filter(i=>i>=0);
      const columns=axis==='column'?[index]:s.columns.map((c,i)=>!visibleColumns||visibleColumns.has(c.id)?i:-1).filter(i=>i>=0);
      const headers=new Set(allTables(book).filter(t=>t.sheet===s.id).flatMap(t=>t.columns.map(col=>key(t.header,col.column))));
      for(const r of rows)for(const c of columns){
        const cell=getCell(s,s.rows[r].id,s.columns[c].id),text=cellText(cell,s,r,c),header=headers.has(key(s.rows[r].id,s.columns[c].id));
        if(axis==='column'){
          context.font=font(cell,header);
          const lines=cellWrapReader(s.rows[r].id,s.columns[c].id)?text.split(/\r?\n/):[text.replace(/[ \t\r\n\f]+/g,' ')];
          const inset=contentInset(s.rows[r].id,s.columns[c].id);
          for(const line of lines){const k=JSON.stringify([context.font,line]);let width=widths.get(k);if(width===undefined){width=context.measureText(line).width;widths.set(k,width);}size=Math.max(size,Math.ceil(width+22+inset));}
        }else{
          const probe=measure.cloneNode() as HTMLElement;probe.style.font=font(cell,header);probe.style.whiteSpace=cellWrapReader(s.rows[r].id,s.columns[c].id)?'pre-wrap':'nowrap';probe.style.width=(s.columns[c].width??145)+'px';probe.style.paddingLeft=10+contentInset(s.rows[r].id,s.columns[c].id)+'px';probe.textContent=text;probes.push(probe);
        }
        if(probes.length){measure.append(...probes);for(const probe of probes)size=Math.max(size,Math.ceil(probe.getBoundingClientRect().height));}
      }
      if(!Number.isFinite(size))throw Error('The measured size is invalid.');
      mutateMetadata(`Auto-fit ${axis}`,()=>{if(axis==='column'){s.columns[index].width=size;measuredRowHeights.clear();}else{s.rows[index].height=size*3/4;measuredRowHeights.delete(s.rows[index].id);}renderedTarget=`${sheetId}:${selected.r}`;},[[...sheetPath(s),axis==='column'?'columns':'rows',index,axis==='column'?'width':'height']]);
    }catch(e){flash(e);}finally{measure.remove();}
  }
const selectedTabs=new Set<string>();let tabSelectionAnchor:string|undefined;
function openSheetTabSettings(ids?:string[]):void{
  const targets=book.sheets.filter(sheet=>ids?ids.includes(sheet.id):selectedTabs.has(sheet.id));
  if(!targets.length){const current=book.sheets.find(sheet=>sheet.id===sheetId);if(current)targets.push(current);}
  if(!targets.length){flash('Select a workbook sheet first.');return;}
  const initialGroup=book.sheetTabGroups?.[targets[0].id]??'',mixed=targets.some(sheet=>(book.sheetTabGroups?.[sheet.id]??'')!==initialGroup);
  const fields=targets.map(sheet=>{
    const counts=sheetSpaceCounts(book,sheet,(sheet.pagination??paginationDefault(book,sheet))?.mode==='calendar');
    return `<label><span>${esc(sheet.name)}</span><input data-sheet-name="${sheet.id}" aria-label="${esc(sheet.name)} sheet name" value="${esc(sheet.name)}" required></label><label>Extra blank rows below used content<input type="number" min="0" max="100000" step="1" data-sheet-space-rows="${sheet.id}" aria-label="${esc(sheet.name)} extra blank rows" value="${counts.rows}" placeholder="Current grid"></label><label>Extra blank columns to the right<input type="number" min="0" max="512" step="1" data-sheet-space-columns="${sheet.id}" aria-label="${esc(sheet.name)} extra blank columns" value="${counts.columns}" placeholder="Current grid"></label>`;
  }).join('');
  dialog('Sheet settings',`<form id="sheet-tab-settings"><fieldset class="reference-selected-tabs"><legend>${targets.length>1?`Selected tabs (${targets.length})`:'Sheet'}</legend>${fields}</fieldset><p class="muted">Extra space is per sheet, beyond all its tables and used cells, groups and dropdown ranges. Gaps between tables and existing cells are preserved. Blank uses the existing grid; zero removes extra visible space without deleting stored rows or columns. At least one grid cell remains.</p><label>Visual group${targets.length>1?' (all selected tabs)':''}<input id="reference-group" value="${esc(mixed?'':initialGroup)}"${mixed?' data-empty-label="Mixed groups"':''} maxlength="120"></label><p class="muted">Visual organization only. Sheets, tables and formulas stay where they are. Shift-click tabs to organize several together.</p><div id="sheet-tab-settings-error" class="error" role="alert" hidden></div></form>`,d=>{
    d.classList.add('sheet-settings','reference-settings');
    mountGroupPicker(referenceHost(),d,[...new Set(Object.values(book.sheetTabGroups??{}))].sort((a,b)=>a.localeCompare(b)));
    const group=d.querySelector<HTMLInputElement>('#reference-group')!,names=[...d.querySelectorAll<HTMLInputElement>('[data-sheet-name]')],problem=d.querySelector<HTMLElement>('#sheet-tab-settings-error')!;
    const apply=()=>{
      const updates=new Map(names.map(input=>[input.dataset.sheetName!,input.value.trim()])),groupChanged=group.dataset.changed==='true',value=group.value.trim();
      const fail=(message:string)=>{problem.textContent=message;problem.hidden=false;return false;};
      const spaces=new Map<string,Sheet['gridSpace']>();
      try{
        for(const target of targets){
          const current=book.sheets.find(sheet=>sheet.id===target.id);if(!current)throw Error('This sheet no longer exists.');
          const next={...current.gridSpace};
          for(const axis of ['rows','columns'] as const){
            const input=d.querySelector<HTMLInputElement>(`[data-sheet-space-${axis}="${target.id}"]`)!;
            if(input.validity.badInput)throw Error('Use a nonnegative whole number for extra space.');
            if(input.value===input.defaultValue)continue;
            if(input.value.trim()==='')delete next[axis];else next[axis]=Number(input.value);
          }
          validateSheetSpace(next);const space=Object.keys(next).length?next:undefined;
          if(space)sheetGridExtent(book,{...current,gridSpace:space});
          spaces.set(target.id,space);
        }
      }catch(error){return fail(error instanceof Error?error.message:String(error));}
      if([...updates].some(([id,name])=>!name||!book.sheets.some(sheet=>sheet.id===id)))return fail('Use a nonempty name for each existing sheet.');
      const allNames=allSheets(book).map(sheet=>(updates.get(sheet.id)??sheet.name).toLowerCase());
      if(new Set(allNames).size!==allNames.length)return fail('Each sheet must have a unique name.');
      if(value.length>120)return fail('Use at most 120 characters for the visual group.');
      if(!groupChanged&&targets.every(sheet=>{const current=book.sheets.find(candidate=>candidate.id===sheet.id);return updates.get(sheet.id)===current?.name&&syncEqual(spaces.get(sheet.id),current?.gridSpace);}))return true;
      return mutate('Update sheet tab settings',()=>{
        for(const [id,name]of updates){
          const sheet=book.sheets.find(sheet=>sheet.id===id)!;sheet.name=name;
          const space=spaces.get(id);if(space)sheet.gridSpace=space;else delete sheet.gridSpace;
          if(groupChanged){
            book.sheetTabGroups??={};
            const canonical=Object.values(book.sheetTabGroups).find(group=>group.toLowerCase()===value.toLowerCase())??value;
            if(canonical)book.sheetTabGroups[id]=canonical;else delete book.sheetTabGroups[id];
          }
        }
        ensureTableSheetSpace(book);
      });
    };
    const close=()=>{if(apply())d.close();};
    d.querySelector<HTMLButtonElement>('.close')!.onclick=close;
    d.addEventListener('cancel',e=>{e.preventDefault();close();});
    d.addEventListener('click',e=>{if(e.target===d){const rect=d.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)close();}});
    d.querySelector('form')!.onsubmit=e=>{e.preventDefault();close();};
  });
}
function selectedReferenceTabs():ReferenceSource[]{
  const selected=new Map<string,ReferenceSource>();
  const collect=(nodes:ReferenceNavigation[])=>{for(const node of nodes){if(selectedTabs.has(node.group?`group:${node.group}`:node.members[0].id))for(const source of node.members)selected.set(source.id,source);collect(node.children);}};collect(referenceNavigation(book));return[...selected.values()];
}
function bindTabs():void{
  const bar=root.querySelector<HTMLElement>(':scope > .sheet-bar')!;
  bar.querySelectorAll<HTMLButtonElement>('[data-sheet-group]').forEach(button=>{
    button.onclick=()=>{
      if(!commitDraft())return;const group=button.dataset.sheetGroup!;
      selectedTabs.clear();
      book.sheetTabCollapsed=book.sheetTabCollapsed?.includes(group)?book.sheetTabCollapsed.filter(name=>name!==group):[...book.sheetTabCollapsed??[],group];
      changed('Toggle visual sheet group',false,false,capturePatch(book,[['sheetTabCollapsed']]));render();
    };
    button.ondblclick=()=>openSheetTabSettings(book.sheets.filter(sheet=>book.sheetTabGroups?.[sheet.id]===button.dataset.sheetGroup).map(sheet=>sheet.id));
    button.oncontextmenu=e=>{e.preventDefault();openSheetTabSettings(book.sheets.filter(sheet=>book.sheetTabGroups?.[sheet.id]===button.dataset.sheetGroup).map(sheet=>sheet.id));};
  });
  const entries=[...bar.querySelectorAll<HTMLElement>('[data-sheet],[data-reference]')],token=(el:HTMLElement)=>el.dataset.referenceGroup?`group:${el.dataset.referenceGroup}`:el.dataset.reference??el.dataset.sheet!;
  for(const id of selectedTabs)if(!entries.some(el=>token(el)===id))selectedTabs.delete(id);
  const highlight=()=>entries.forEach(el=>{const selected=selectedTabs.size>1&&selectedTabs.has(token(el));el.classList.toggle('tab-multi-selected',selected);el.setAttribute('aria-pressed',String(selected));});
  entries.forEach(el=>{
    const reference=!!el.dataset.reference,mime=reference?'application/x-fnt-reference':'application/x-fnt-sheet',id=el.dataset.reference??el.dataset.sheet!;
    const group=el.dataset.referenceGroup;
    if(group)el.setAttribute('aria-expanded',String(book.pickerSources[`dd-group-collapsed:${group.toLowerCase()}`]!=='true'));
    el.onclick=e=>{if((e.target as HTMLElement).closest('input')||!commitDraft())return;
      if(e.shiftKey){e.preventDefault();const visible=entries.filter(entry=>entry.getClientRects().length>0),at=visible.findIndex(entry=>token(entry)===(tabSelectionAnchor??referenceId??sheetId)),end=visible.indexOf(el);selectedTabs.clear();for(const entry of visible.slice(Math.min(at<0?end:at,end),Math.max(at<0?end:at,end)+1))selectedTabs.add(token(entry));highlight();return;}
      selectedTabs.clear();selectedTabs.add(token(el));tabSelectionAnchor=token(el);highlight();
      if(group){const key=`dd-group-collapsed:${group.toLowerCase()}`;book.pickerSources[key]=book.pickerSources[key]==='true'?'false':'true';changed('Toggle dropdown group',false,false,capturePatch(book,[['pickerSources']]));render();}else if(reference){if(referenceId!==id)openReferences(id);}else if(sheetId!==id){
        rememberView();sheetId=id;selected={r:0,c:0};anchor={...selected};selectionKind='cells';tableSelectionMode=false;tableSelectionTarget=undefined;selectionScope=undefined;
        let view:SavedGridView|undefined;
        try{const saved=sessionStorage.getItem(`fnt-sheet-view:${book.id}:${id}`);if(saved)view=restoreView(undefined,saved);}catch(e){flash(e);}
        renderRestoredView(view);
      }};
    el.ondblclick=()=>inlineTabName(el);
    el.oncontextmenu=e=>{e.preventDefault();if(commitDraft())tabMenu(el,e.clientX,e.clientY);};
    el.onkeydown=e=>{if(e.key==='F2'){e.preventDefault();inlineTabName(el);}else if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();const rect=el.getBoundingClientRect();tabMenu(el,rect.left,rect.top);}};
    el.draggable=true;
    el.ondragstart=e=>{if(!commitDraft()){e.preventDefault();return;}if(!selectedTabs.has(token(el))){selectedTabs.clear();selectedTabs.add(token(el));highlight();}e.dataTransfer?.setData(mime,group?`group:${group}`:id);e.dataTransfer?.setData(mime+'-selection',JSON.stringify(entries.filter(entry=>selectedTabs.has(token(entry))).map(token)));if(e.dataTransfer)e.dataTransfer.effectAllowed='move';};
    const hide=()=>{const marker=root.querySelector<HTMLElement>('.tab-drop-marker');if(marker)marker.hidden=true;root.querySelectorAll('.tab-nest-target').forEach(node=>node.classList.remove('tab-nest-target'));};
    el.ondragend=hide;el.ondragleave=hide;
    el.ondragover=e=>{if(!e.dataTransfer?.types.includes(mime))return;e.preventDefault();hide();const marker=root.querySelector<HTMLElement>('.tab-drop-marker')!,rect=el.getBoundingClientRect(),tabs=el.closest<HTMLElement>('.tabs')!,fraction=(e.clientX-rect.left)/rect.width;if(group&&fraction>.25&&fraction<.75){el.classList.add('tab-nest-target');return;}marker.style.left=rect.left-tabs.getBoundingClientRect().left+tabs.scrollLeft+(e.clientX>=rect.left+rect.width/2?rect.width:0)-2+'px';marker.hidden=false;};
    el.ondrop=e=>{const moving=e.dataTransfer?.getData(mime);if(!moving)return;e.preventDefault();hide();mutate('Reorder tabs',()=>{
      const encoded=e.dataTransfer?.getData(mime+'-selection'),multiple=encoded?JSON.parse(encoded):[moving];if(!Array.isArray(multiple)||!multiple.every(id=>typeof id==='string'))throw Error('Invalid dragged tab selection.');
      if(reference){const rect=el.getBoundingClientRect(),fraction=(e.clientX-rect.left)/rect.width;reorderReferenceSelection(book,multiple,group?`group:${group}`:id,fraction>=.5,!!group&&fraction>.25&&fraction<.75);return;}
      if(multiple.length>1){const ids=new Set(multiple),movingSheets=book.sheets.filter(s=>ids.has(s.id)),remaining=book.sheets.filter(s=>!ids.has(s.id));if(movingSheets.length!==ids.size)throw Error('A selected sheet no longer exists.');if(ids.has(id))return;const index=remaining.findIndex(s=>s.id===id)+(e.clientX>=el.getBoundingClientRect().left+el.getBoundingClientRect().width/2?1:0);remaining.splice(index,0,...movingSheets);book.sheets=remaining;return;}
      const items=reference?book.references!:book.sheets,from=items.findIndex(s=>s.id===moving),to=items.findIndex(s=>s.id===id);if(from<0||to<0)throw Error('The dragged tab no longer exists.');
      const boundary=to+(e.clientX>=el.getBoundingClientRect().left+el.getBoundingClientRect().width/2?1:0);
      move<Sheet|ReferenceSource>(items,from,boundary-(from<boundary?1:0));
    });};
  });
  highlight();
}
function inlineTabName(el:HTMLElement):void{
  if(!commitDraft())return;
  const reference=!!el.dataset.reference,id=el.dataset.reference??el.dataset.sheet!,entry=reference?book.references?.find(s=>s.id===id):allSheets(book).find(s=>s.id===id);if(!entry)return;
  const group=el.dataset.referenceGroup,style=getComputedStyle(el),pseudo=getComputedStyle(el,'::before'),width=el.getBoundingClientRect().width,contentWidth=Math.max(1,width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth)-(pseudo.content==='none'?0:parseFloat(pseudo.width)+parseFloat(pseudo.marginRight)));
  el.draggable=false;el.style.minWidth=width+'px';const input=document.createElement('input');input.value=group?group.split(' / ').at(-1)!:(reference?referenceLabel(entry as ReferenceSource):entry.name);input.style.width=contentWidth+'px';input.setAttribute('aria-label',group?'Rename group':reference?'Rename list':'Rename sheet');el.replaceChildren(input);input.onclick=e=>e.stopPropagation();
  const measure=document.createElement('canvas').getContext('2d')!;measure.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;input.oninput=()=>{input.style.width=Math.max(contentWidth,Math.ceil(measure.measureText(input.value).width)+1)+'px';};input.focus();input.select();
  let done=false;
  const commit=()=>{if(done)return;done=true;const name=input.value.trim();if(!name){flash('Use a nonempty tab name.');render();return;}
    if(!mutate('Rename tab',()=>{if(group){renameReferenceGroup(book,group,name);return;}if(reference){const source=book.references?.find(s=>s.id===id);if(!source)throw Error('This list was removed.');setReferencePresentation(book,source,name,source.group);return;}const target=allSheets(book).find(s=>s.id===id);if(!target)throw Error('This tab was removed.');if(allSheets(book).some(s=>s.id!==id&&s.name.toLowerCase()===name.toLowerCase()))throw Error('That tab name is already in use.');target.name=name;})){done=false;input.focus();input.select();}
  };
  input.onblur=commit;input.onkeydown=e=>{e.stopPropagation();if(e.isComposing)return;if(e.key==='Enter'){e.preventDefault();commit();}if(e.key==='Escape'){done=true;render();}};
}
function tabMenu(el:HTMLElement,x:number,y:number):void{
  document.querySelector('.tab-context-menu')?.remove();const reference=!!el.dataset.reference,id=el.dataset.reference??el.dataset.sheet!,controller=new AbortController(),menu=document.createElement('div');
  menu.className='tab-context-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Tab commands');document.body.append(menu);
  const close=()=>{controller.abort();menu.remove();};
  const button=(text:string,fn:()=>void)=>{const b=document.createElement('button');b.textContent=text;b.setAttribute('role','menuitem');b.onclick=()=>{close();fn();};menu.append(b);};
  const items=()=>reference?book.references!:book.sheets;
  button('Rename',()=>inlineTabName(el));
  const group=el.dataset.referenceGroup;
  for(const [label,delta] of [['Move left',-1],['Move right',1]] as const)button(label,()=>mutate('Move tab',()=>{if(group){moveReferenceGroup(book,group,delta);return;}const list=items(),at=list.findIndex(s=>s.id===id);move<Sheet|ReferenceSource>(list,at,at+delta);}));
  if(group)button('Ungroup dropdowns',()=>mutate('Ungroup dropdowns',()=>{for(const source of book.references??[])if(source.group?.toLowerCase()===group.toLowerCase()||source.group?.toLowerCase().startsWith(group.toLowerCase()+' / '))source.group=[...group.split(' / ').slice(0,-1),...source.group!.slice(group.length).split(' / ').filter(Boolean)].join(' / ')||undefined;}));
  else if(reference){button('Group',()=>{const source=book.references?.find(s=>s.id===id);if(source)groupReference(referenceHost(),source);});button('Dropdown settings',()=>{const source=book.references?.find(s=>s.id===id),targets=selectedReferenceTabs();if(source)referenceSettings(referenceHost(),source,targets.some(s=>s.id===id)?targets:undefined);});button('Duplicate',()=>{const targets=selectedReferenceTabs(),source=book.references?.find(s=>s.id===id),copies:string[]=[];if(!source){flash('This DD no longer exists.');return;}if(mutate('Duplicate DD tabs',()=>{for(const target of targets.some(s=>s.id===id)?targets:[source])copies.push(duplicateReference(book,target).id);})){referenceHost().open(copies[0],copies);}});}
  else{
    button('Sheet settings',()=>openSheetTabSettings(selectedTabs.has(id)?undefined:[id]));
    button('Duplicate',()=>mutate('Duplicate sheet',()=>{const source=allSheets(book).find(s=>s.id===id);if(!source)throw Error('Sheet was removed.');sheetId=duplicateSheet(book,source).id;}));
    button('Tab color',()=>{const s=allSheets(book).find(s=>s.id===id)!;dialog('Tab color',`<form><label>Color<input type="color" id="sheet-color" value="${esc(s.color)}"></label><button class="primary">Apply color</button></form>`,d=>{d.querySelector('form')!.onsubmit=e=>{e.preventDefault();mutate('Tab color',()=>{s.color=d.querySelector<HTMLInputElement>('#sheet-color')!.value;});d.close();};});});
    button('Delete',()=>confirmAction('Delete sheet?', 'Deleted references become #REF!. Undo restores the complete sheet.',()=>mutate('Delete sheet',()=>{if(book.sheets.length===1)throw Error('Keep at least one sheet.');book.sheets=book.sheets.filter(s=>s.id!==id);replaceTables(book,allTables(book).filter(t=>t.sheet!==id));book.names=book.names.filter(n=>n.sheet!==id);if(sheetId===id){sheetId=book.sheets[0].id;selected={r:0,c:0};anchor={...selected};}})));
  }
  const rect=menu.getBoundingClientRect();menu.style.left=Math.max(4,Math.min(x,innerWidth-rect.width-4))+'px';menu.style.top=Math.max(4,Math.min(y,innerHeight-rect.height-4))+'px';
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target as Node))close();},{signal:controller.signal});
  menu.onkeydown=e=>{if(e.key==='Escape'||e.key==='Tab'){close();el.focus({preventScroll:true});e.stopPropagation();}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();const buttons=[...menu.querySelectorAll('button')],i=buttons.indexOf(document.activeElement as HTMLButtonElement);buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();}};
  menu.querySelector('button')!.focus();
}
async function importReferenceSources(file?:File):Promise<void>{
  if(busy||!commitDraft())return;
  const replacementSession=captureNutritionSession();
  busy=true;status='Importing supporting sources locally - logs retained';renderStatus();
  let notice='';
  try{
    await flush();if(savedGeneration!==generation)throw Error('Save failed. Import cancelled.');
    const before=await store.backup({...state,book:clone(book)}),attached=before.originals.find(o=>o.id===book.importReport?.originalId);
    if(!file&&(!attached||attached.omitted))throw Error('Select the original local Excel file in this browser. Full backups do not include original Excel files.');
    const bytes=file?await file.arrayBuffer():Uint8Array.from(atob(attached!.data),c=>c.charCodeAt(0)).buffer;
    const[{importXlsx},{mergeReferences}]=await Promise.all([import('./xlsx'),import('./references-import')]);
    const source=await importXlsx(bytes,file?.name??attached!.name,{sheets:['Ingredients','Dropdowns','Convert','MealDD']});
    if(source.nativeBackup)throw Error('Restore a Fnt native snapshot through File; supporting-source import requires the original Excel workbook.');
    const existing=before.originals.find(o=>o.data===source.original.data),original=existing?.id??source.original.id;
    const result=mergeReferences(book,source.book,original,!!existing);
    if(!result.changed){notice='These original sources are already imported. Current edits, labels and ordering were kept.';status='Saved in this browser - supporting sources already imported';return;}
    if(!result.book.importReport)result.book.importReport={originalId:original,entries:['Supporting sources imported locally; real logs and Ingredients were not imported.'],formulaCount:0,unsupported:{}};
    await replaceNutritionWorkbook(replacementSession,()=>store.save(result.book,state.version,'Supporting data import',true,existing?undefined:source.original,{localOnly:true,recoveryArchive:stringifyArchive(before)}),()=>{
      token='';book=clone(state.book);engine=new Engine(book);generation++;savedGeneration=generation;installUndoHistory();selectionKind='cells';
      const lists=result.counts.filter(t=>t.name!=='Convert'),rules=result.counts.find(t=>t.name==='Convert')!;
      notice=`Imported ${lists.length} lists (${lists.map(t=>`${t.name}: ${t.rows}`).join(', ')}), ${rules.rows} conversion rules / ${rules.columns} fields. ${result.derivedUnavailable?'MealDD keeps its original definition but is unavailable until its actual source Meals is connected; example Meals were not linked.':'MealDD is connected to its original source.'} Full pre-import archive saved; sync disconnected.`;
      status='Saved in this browser - supporting sources imported; sync disconnected';channel?.postMessage({version:state.version});render();
    });
  }catch(e){notice=e instanceof Error?e.message:String(e);status='Supporting import cancelled - previous data retained';flash(e);}
  finally{busy=false;renderStatus();openReferences(undefined,notice);}
}
function openFind():void {
  dialog('Find and Replace',`<div class="find-tabs panel-tabs" role="tablist" aria-label="Search mode"><button id="text-tab" role="tab" aria-controls="find-controls">Text</button><button id="membership-tab" role="tab" aria-controls="membership-panel">Rows/Columns</button></div>
    <div id="find-controls" class="find-controls" role="tabpanel"><label>Find<input id="find-text" type="search" autocomplete="off"></label><div id="replace-fields"></div>
    <details class="find-options" open><summary>Search options</summary><div class="find-selectors"><label>Within<select id="find-within"><option value="selected">Selected sheets</option><option value="workbook">Workbook</option></select></label><label>Direction<select id="find-direction"><option value="down">Down</option><option value="up">Up</option></select></label></div>
    <div class="find-flags"><label class="inline"><input id="find-case" type="checkbox">Match case</label><label class="inline"><input id="find-entire" type="checkbox">Match entire cell contents</label><label class="inline"><input id="find-first-column" type="checkbox">Show first column</label></div>
    <fieldset class="find-scope"><legend>Search sheets</legend><label class="inline"><input id="find-all-sheets" type="checkbox">All</label>${allSheets(book).map(s=>`<label class="inline"><input type="checkbox" name="scope" value="${s.id}" ${s.id===sheetId?'checked':''}>${esc(s.name)}</label>`).join('')}</fieldset></details></div>
    <div class="find-results-panel"><p id="find-count" role="status">Results found (0)</p><div id="find-results" class="find-results-scroll"></div><div class="find-pagination" hidden><button id="find-previous-page" aria-label="Previous results page">Previous</button><span id="find-page-count"></span><button id="find-next-page" aria-label="Next results page">Next</button></div></div>
    <p id="find-feedback" class="find-feedback" role="status"></p><div class="button-row find-actions"><button id="find-next" class="primary">Find next</button><button id="find-all">Find all</button><span id="replace-actions" class="button-row"></span></div>
    <div id="membership-panel" class="membership-panel" role="tabpanel" aria-labelledby="membership-tab" hidden>
      <div class="membership-tools"><button id="membership-scan">Scan workbook</button><span id="membership-count" role="status"></span></div>
      <div class="find-results-scroll membership-results"><table class="spreadsheet-grid find-results-table"><colgroup><col style="width:34px"><col style="width:60px"><col></colgroup><thead><tr><th><input type="checkbox" id="membership-all" aria-label="Select all membership results"></th><th scope="col">Position</th><th scope="col">Contents</th></tr></thead><tbody></tbody></table></div>
      <div class="find-pagination" id="membership-pagination" hidden><button id="membership-previous">Previous</button><span id="membership-page"></span><button id="membership-next">Next</button></div>
      <p class="find-feedback" id="membership-feedback" role="status"></p><div class="button-row"><button id="membership-convert" class="primary" disabled>Convert to table</button></div></div>`,d=>{
    d.classList.add('find-dialog');
    const field=<T extends HTMLElement>(id:string)=>d.querySelector<T>('#'+id)!;
    const input=field<HTMLInputElement>('find-text'),scopes=[...d.querySelectorAll<HTMLInputElement>('input[name=scope]')],all=field<HTMLInputElement>('find-all-sheets');
    const within=mountSelectDropdown(field<HTMLSelectElement>('find-within'));
    mountSelectDropdown(field<HTMLSelectElement>('find-direction'));
    type Match={sid:string;row:string;column:string;r:number;c:number;value:string};
    let matches:Match[]=[],active:string|undefined,resultPage=0,replacement='',searchVersion=0,searching=false;
    const replaced=new Set<string>();
    let searchTimer:ReturnType<typeof setTimeout>|undefined;
    let previewObserver:IntersectionObserver|undefined,painted='';
    const searchTasks=new MessageChannel(),searchYields:(()=>void)[]=[];
    searchTasks.port1.onmessage=()=>searchYields.shift()?.();
    const yieldSearch=()=>new Promise<void>(resolve=>{searchYields.push(resolve);searchTasks.port2.postMessage(null);});
    d.addEventListener('close',()=>{searchVersion++;clearTimeout(searchTimer);previewObserver?.disconnect();searchYields.splice(0).forEach(resolve=>resolve());searchTasks.port1.close();searchTasks.port2.close();},{once:true});
    const identity=(m:Match)=>`${m.sid}:${m.row}:${m.column}`;
    const source=(m:Match)=>allSheets(book).find(s=>s.id===m.sid)!;
    const literal=(m:Match)=>{const cell=getCell(source(m),m.row,m.column);return !replaced.has(identity(m))&&!cell.formula&&!cell.binding&&typeof cell.value==='string';};
    const matcher=()=>createTextSearch(input.value,{matchCase:field<HTMLInputElement>('find-case').checked,entire:field<HTMLInputElement>('find-entire').checked});
    const feedback=(text:string,bad=false)=>{const el=field('find-feedback');el.textContent=text;el.classList.toggle('bad',bad);el.setAttribute('role',bad?'alert':'status');};
    const buttons=()=>{
      field<HTMLButtonElement>('find-next').disabled=searching||!matches.length;
      field<HTMLButtonElement>('find-all').disabled=!input.value||!scopes.some(s=>s.checked);
      const current=matches.find(m=>identity(m)===active);
      const single=d.querySelector<HTMLButtonElement>('#replace-one'),multiple=d.querySelector<HTMLButtonElement>('#replace-all');
      if(single){single.disabled=searching||(current?!literal(current):!matches.some(literal));single.title='Replaces literal text only';}
      if(multiple)multiple.disabled=searching||!matches.some(literal);
    };
    const paint=()=>{
      const showFirst=field<HTMLInputElement>('find-first-column').checked,signature=`${searchVersion}:${resultPage}:${displayedVersion}:${showFirst}:${replaced.size}`;
      if(painted===signature){
        field('find-results').querySelectorAll<HTMLElement>('[data-find-match]').forEach(row=>row.setAttribute('aria-selected',String(identity(matches[Number(row.dataset.findMatch)])===active)));buttons();return;
      }
      painted=signature;previewObserver?.disconnect();
      const search=matcher(),highlight=(value:string)=>{
        let end=0,html='';
        for(const range of search.ranges(value)){html+=esc(value.slice(end,range.start))+`<span class="find-match-text">${esc(value.slice(range.start,range.end))}</span>`;end=range.end;}
        return html+esc(value.slice(end));
      };
      type Preview={sheet:ReturnType<typeof source>;table:ReturnType<typeof tableAt>;start:number;items:{match:Match;index:number}[]};
      const previews=new Map<string,Preview>();
      const owners=allTables(book).map(table=>({table,rows:new Set([table.header,...table.rows]),columns:new Set(table.columns.map(c=>c.column))}));
      matches.slice(resultPage*200,resultPage*200+200).forEach((m,j)=>{
        const s=source(m),table=owners.find(owner=>owner.table.sheet===m.sid&&owner.rows.has(m.row)&&owner.columns.has(m.column))?.table,start=Math.max(0,Math.min(m.c-3,s.columns.length-8)),id=`${s.id}:${table?.id??'sheet'}:${start}`;
        if(!previews.has(id))previews.set(id,{sheet:s,table,start,items:[]});
        previews.get(id)!.items.push({match:m,index:resultPage*200+j});
      });
      let previous='';
      const results=[...previews.values()].map(({sheet:s,table,start,items})=>{
        const sheetHeading=previous===s.id?'':findSheetHeaderHtml(s.name);previous=s.id;
        const context=s.columns.slice(start,start+8),columns=showFirst?[...new Set([s.columns[0],...context])]:context,positions=new Map(context.map((column,index)=>[column,start+index]));
        if(showFirst)positions.set(s.columns[0],0);
        const headers=table?columns.map(column=>`<th scope="col"${showFirst&&column===s.columns[0]?' class="row-identity"':''}>${esc(table.columns.find(field=>field.column===column.id)?.name??'')}</th>`).join(''):showFirst?columns.map(column=>`<th scope="col"${column===s.columns[0]?' class="row-identity"':''}>${letters(positions.get(column)!)}</th>`).join(''):`<th scope="colgroup" colspan="${columns.length}">Row preview (up to 8 cells)</th>`;
        const matchedColumns=new Set(items.map(({match})=>match.column)),widths=columns.map(column=>matchedColumns.has(column.id)?160:110),width=50+widths.reduce((sum,width)=>sum+width,0);
        const rows=items.map(({match:m,index})=>{
          const done=replaced.has(identity(m)),preview=columns.map(column=>{
            const c=positions.get(column)!,address=`${letters(c)}${m.r+1}`,matched=column.id===m.column;
            return`<td data-find-context="${address}" data-find-column="${c}" class="${matched?'find-context-match':''}${showFirst&&column===s.columns[0]?' row-identity':''}" aria-label="${address}${matched?', matched cell':''}">${matched?(done?esc(m.value):highlight(m.value)):''}</td>`;
          }).join('');
          return`<tr data-find-match="${index}"${done?' data-find-replaced="true"':''} tabindex="0" aria-label="${done?'Replaced':'Match'} ${letters(m.c)}${m.r+1}" aria-selected="${identity(m)===active}"><th scope="row">${letters(m.c)}${m.r+1}</th>${preview}</tr>`;
        }).join('');
        return`${sheetHeading}${table?`<div class="find-table-header">Table: ${esc(table.name)}</div>`:''}<table class="spreadsheet-grid find-results-table find-row-results" style="--find-preview-width:${width}px" ${table?`data-find-table="${esc(table.id)}"`:''} aria-label="${esc(table?.name??s.name)} result previews"><colgroup><col style="width:50px">${widths.map(width=>`<col style="width:${width}px">`).join('')}</colgroup><thead><tr><th scope="col">Cell</th>${headers}</tr></thead><tbody>${rows}</tbody></table>`;
      }).join('');
      field('find-results').innerHTML=results;
      const paintedVersion=searchVersion;
      previewObserver=new IntersectionObserver(entries=>{
        if(paintedVersion!==searchVersion)return;
        for(const entry of entries)if(entry.isIntersecting){
          const row=entry.target as HTMLElement,m=matches[Number(row.dataset.findMatch)],s=source(m);
          row.querySelectorAll<HTMLElement>('[data-find-column]').forEach(cell=>{
            const c=Number(cell.dataset.findColumn),value=cellText(getCell(s,m.row,s.columns[c].id),s,m.r,c);
            cell.title=value;cell.innerHTML=s.columns[c].id===m.column&&!replaced.has(identity(m))?highlight(value):esc(value);
          });previewObserver!.unobserve(row);
        }
      },{root:field('find-results'),rootMargin:'150px'});
      field('find-results').querySelectorAll('[data-find-match]').forEach(row=>previewObserver!.observe(row));
      field('find-count').textContent=searching?'Searching…':`Results found (${matches.length})`;
      d.querySelector<HTMLElement>('.find-pagination')!.hidden=matches.length<=200;
      field('find-page-count').textContent=`${resultPage*200+1}-${Math.min(matches.length,resultPage*200+200)} of ${matches.length}`;
      field<HTMLButtonElement>('find-previous-page').disabled=searching||resultPage===0;
      field<HTMLButtonElement>('find-next-page').disabled=searching||(resultPage+1)*200>=matches.length;
      buttons();
    };
    const draw=async(reset=true):Promise<boolean>=>{
      clearTimeout(searchTimer);
      searchTimer=undefined;
      const version=++searchVersion,startedGeneration=generation;
      if(reset){active=undefined;resultPage=0;replaced.clear();feedback('');}
      const chosen=new Set(scopes.filter(s=>s.checked).map(s=>s.value)),search=matcher(),found:Match[]=[];
      matches=[];searching=!!input.value;engine.beginPass();paint();
      let slice=performance.now(),previewTime=slice,previewCount=0,progressTime=slice,progressCount=-1;
      if(input.value)for(const s of allSheets(book).filter(s=>chosen.has(s.id))){
        const rows=new Map(s.rows.map((r,i)=>[r.id,i])),columns=new Map(s.columns.map((c,i)=>[c.id,i]));
        for(const k of Object.keys(s.cells)){
          if(version!==searchVersion||!d.open)return false;
          const cell=s.cells[k];
          const [row,column]=k.split(':'),r=rows.get(row),c=columns.get(column);if(r===undefined||c===undefined)continue;
          const value=cellText(cell,s,r,c);if(value&&search.matches(value))found.push({sid:s.id,row,column,r,c,value});
          if(performance.now()-slice>=6){
            if(Math.min(found.length,200)>previewCount&&(previewCount===0||performance.now()-previewTime>=100)){
              matches=found.slice(0,200);painted='';paint();previewCount=matches.length;previewTime=performance.now();
            }
            if(found.length!==progressCount&&performance.now()-progressTime>=100){
              field('find-count').textContent=`Searching… ${found.length} matches so far`;
              progressCount=found.length;progressTime=performance.now();
            }
            await yieldSearch();
            if(version!==searchVersion||!d.open)return false;
            if(startedGeneration!==generation)return draw(reset);
            engine.beginPass();slice=performance.now();
          }
        }
      }
      if(version!==searchVersion)return false;
      if(input.value)for(const [address]of engine.spills){
        const [sid,row,column]=address.split(':');if(!chosen.has(sid))continue;
        const s=allSheets(book).find(s=>s.id===sid);if(!s||key(row,column) in s.cells)continue;
        const r=s.rows.findIndex(r=>r.id===row),c=s.columns.findIndex(c=>c.id===column);if(r<0||c<0)continue;
        const value=cellText(getCell(s,row,column),s,r,c);
        if(value&&search.matches(value))found.push({sid,row,column,r,c,value});
      }
      const order=new Map(allSheets(book).map((s,i)=>[s.id,i]));
      matches=found.sort((a,b)=>order.get(a.sid)!-order.get(b.sid)!||a.r-b.r||a.c-b.c);
      searching=false;painted='';
      if(active&&!matches.some(m=>identity(m)===active))active=undefined;
      resultPage=Math.min(resultPage,Math.max(0,Math.ceil(matches.length/200)-1));paint();
      if(input.value&&!chosen.size)feedback('Select at least one sheet to search.',true);
      return true;
    };
    const reveal=(s:ReturnType<typeof source>,rowId:string,columnId:string)=>revealGridCell(s,rowId,columnId,'Reveal search result');
    const go=(index:number)=>{
      if(searching){feedback('Searching… wait for the complete results.');return;}
      const m=matches[index];if(!m)return;
      const s=source(m);if(!reveal(s,m.row,m.column)){feedback(error,true);return;}
      sheetId=s.id;referenceId=undefined;workbookView=undefined;extraSelections=[];selected={r:m.r,c:m.c};anchor={...selected};selectionKind='cells';scrollTarget={row:m.r,contextRows:1};page=Math.floor(m.r/60);active=identity(m);resultPage=Math.floor(index/200);render();paint();
      d.querySelector<HTMLElement>(`[data-find-match="${index}"]`)?.scrollIntoView({block:'nearest'});
    };
    const next=()=>{
      if(searching){feedback('Searching… wait for the complete results.');return;}
      if(!matches.length)return;
      const up=field<HTMLSelectElement>('find-direction').value==='up',current=matches.findIndex(m=>identity(m)===active);
      if(current>=0){go((current+(up?-1:1)+matches.length)%matches.length);return;}
      const order=allSheets(book).findIndex(s=>s.id===sheetId),after=(m:Match)=>allSheets(book).findIndex(s=>s.id===m.sid)-order||m.r-selected.r||m.c-selected.c;
      const index=up?matches.reduce((last,m,i)=>after(m)<0?i:last,-1):matches.findIndex(m=>after(m)>0);go(index<0?(up?matches.length-1:0):index);
    };
    const replace=async(every:boolean)=>{
      if(searching){feedback('Searching… wait for the complete results.');return;}
      if(!every&&!active)next();
      const targets=every?matches:matches.filter(m=>identity(m)===active),editable=targets.filter(literal),search=matcher();let changed=0;
      const changedMatches:{match:Match;value:string}[]=[];
      if(!editable.length){feedback('Only literal text can be replaced. Formula and linked cells are unchanged.',true);return;}
      if(!mutate('Replace literal text',()=>{for(const m of editable){
        const s=source(m),cell=getCell(s,m.row,m.column);if(typeof cell.value!=='string'||cell.formula||cell.binding)throw Error('This result changed. Search again before replacing it.');
        if(cell.value!==m.value)throw Error('This result changed. Search again before replacing it.');
        const value=search.replace(cell.value,replacement);if(value===cell.value)continue;
        const table=allTables(book).find(t=>t.sheet===m.sid&&t.header===m.row&&t.columns.some(c=>c.column===m.column));
        if(table)renameColumn(book,table,table.columns.find(c=>c.column===m.column)!.id,value);
        else assignCellInput(book,s,m.row,m.column,{...cell,value});changed++;changedMatches.push({match:m,value});
      }})){feedback(error,true);return;}
      for(const {match,value} of changedMatches){replaced.add(identity(match));match.value=value;}
      painted='';paint();feedback(`${changed} literal cell${changed===1?'':'s'} replaced.${targets.length>editable.length?` ${targets.length-editable.length} other results left unchanged.`:''}`);
    };
    field('replace-fields').innerHTML=`<label id="replace-label">Replace with<input id="replace-text"></label>`;
    field('replace-actions').innerHTML='<button id="replace-one">Replace</button><button id="replace-all">Replace all</button>';
    field<HTMLInputElement>('replace-text').oninput=e=>replacement=(e.target as HTMLInputElement).value;
    field<HTMLButtonElement>('replace-one').onclick=()=>replace(false);field<HTMLButtonElement>('replace-all').onclick=()=>replace(true);
    let gaps:ReturnType<typeof tableMembershipGaps>=[],gapPage=0,gapGeneration=generation;
    const selectedGaps=new Set<string>(),gapId=(gap:typeof gaps[number])=>`${gap.table}:${gap.axis}:${gap.member}`;
    const gapButtons=()=>{
      field<HTMLButtonElement>('membership-convert').disabled=!selectedGaps.size;
      const all=field<HTMLInputElement>('membership-all');all.disabled=!gaps.length;all.checked=!!gaps.length&&selectedGaps.size===gaps.length;all.indeterminate=!!selectedGaps.size&&selectedGaps.size<gaps.length;
    };
    const paintGaps=()=>{
      let previous='',previousTable='';engine.beginPass();
      const entries=gaps.slice(gapPage*200,gapPage*200+200).map((gap,j)=>{
        const index=gapPage*200+j,s=allSheets(book).find(s=>s.id===gap.sheet)!,table=allTables(book).find(t=>t.id===gap.table)!;
        const position=gap.axis==='row'?`Row ${gap.index+1}`:`Column ${letters(gap.index)}`;
        const ids=new Set(gap.axis==='row'?table.columns.map(field=>field.column):[table.header,...table.rows]),items=gap.axis==='row'?s.columns:s.rows,indices=items.flatMap((item,i)=>ids.has(item.id)?[i]:[]);
        const start=indices[0],end=Math.min(start+8,indices.at(-1)!+1);
        const cells=Array.from({length:end-start},(_,i)=>{
          const r=gap.axis==='row'?gap.index:start+i,c=gap.axis==='column'?gap.index:start+i;
          return{address:`${letters(c)}${r+1}`,value:cellText(getCell(s,s.rows[r].id,s.columns[c].id),s,r,c)};
        });
        return{gap,index,s,table,position,cells};
      });
      const count=Math.max(1,...entries.map(entry=>entry.cells.length)),preview=field('membership-panel').querySelector('table')!;
      preview.style.width=`${94+count*110}px`;
      preview.querySelector('colgroup')!.innerHTML=`<col style="width:34px"><col style="width:60px"><col span="${count}" style="width:110px">`;
      preview.querySelector<HTMLTableCellElement>('thead th:last-child')!.colSpan=count;
      preview.querySelector('tbody')!.innerHTML=entries.map(({gap,index,s,table,position,cells})=>{
        const header=previous===s.id?'':findSheetHeaderHtml(s.name,count+2);
        const subheader=previous===s.id&&previousTable===table.id?'':`<tr class="find-table-header"><th colspan="${count+2}">Table: ${esc(table.name)}</th></tr>`;previous=s.id;previousTable=table.id;
        const contents=Array.from({length:count},(_,i)=>{const cell=cells[i];return cell?`<td data-membership-context="${cell.address}" aria-label="${cell.address}" title="${esc(cell.value)}">${esc(cell.value)}</td>`:'<td></td>';}).join('');
        return`${header}${subheader}<tr data-membership-result="${index}" tabindex="0" aria-label="${esc(table.name)} ${position}"><td><input type="checkbox" aria-label="${esc(table.name)} ${position}" ${selectedGaps.has(gapId(gap))?'checked':''}></td><th scope="row">${position}</th>${contents}</tr>`;
      }).join('');
      field('membership-count').textContent=`${gaps.length} sheet-only rows/columns`;
      field('membership-pagination').hidden=gaps.length<=200;
      field('membership-page').textContent=`${gapPage*200+1}-${Math.min(gaps.length,gapPage*200+200)} of ${gaps.length}`;
      field<HTMLButtonElement>('membership-previous').disabled=gapPage===0;field<HTMLButtonElement>('membership-next').disabled=(gapPage+1)*200>=gaps.length;
      gapButtons();
    };
    const scanGaps=()=>{
      gaps=tableMembershipGaps(book);selectedGaps.clear();gapPage=0;gapGeneration=generation;paintGaps();
      const feedback=field('membership-feedback');feedback.textContent=gaps.length?'These are rows / columns that are currently sitting between table rows / columns but are not part of the table.':'No sheet-only rows or columns found between table members.';feedback.classList.remove('bad');feedback.setAttribute('role','status');
    };
    field('membership-panel').querySelector('tbody')!.onchange=e=>{
      const row=(e.target as HTMLElement).closest<HTMLElement>('[data-membership-result]');
      if(!row)return;const id=gapId(gaps[Number(row.dataset.membershipResult)]);
      if((e.target as HTMLInputElement).checked)selectedGaps.add(id);else selectedGaps.delete(id);gapButtons();
    };
    const visitGap=(e:Event)=>{
      if((e.target as HTMLElement).closest('input,button'))return;
      const row=(e.target as HTMLElement).closest<HTMLElement>('[data-membership-result]');if(!row)return;
      if(generation!==gapGeneration){const message=field('membership-feedback');message.textContent='The workbook changed. Scan again before navigating.';message.classList.add('bad');message.setAttribute('role','alert');return;}
      const gap=gaps[Number(row.dataset.membershipResult)],s=allSheets(book).find(sheet=>sheet.id===gap.sheet)!,table=allTables(book).find(table=>table.id===gap.table)!;
      const r=gap.axis==='row'?s.rows.findIndex(row=>row.id===gap.member):s.rows.findIndex(row=>row.id===table.header),c=gap.axis==='column'?s.columns.findIndex(column=>column.id===gap.member):s.columns.findIndex(column=>column.id===table.columns[0].column);
      if(!reveal(s,s.rows[r].id,s.columns[c].id)){const message=field('membership-feedback');message.textContent=error;message.classList.add('bad');message.setAttribute('role','alert');return;}
      sheetId=s.id;referenceId=undefined;workbookView=undefined;extraSelections=[];selectionScope=undefined;tableSelectionMode=false;tableSelectionTarget=undefined;
      anchor=gap.axis==='row'?{r,c:0}:{r:0,c};selected=gap.axis==='row'?{r,c:s.columns.length-1}:{r:s.rows.length-1,c};selectionKind=gap.axis==='row'?'rows':'columns';scrollTarget={row:r,contextRows:1};page=Math.floor(r/60);
      d.close();render();root.querySelector<HTMLElement>(`td[data-r="${r}"][data-c="${c}"]`)?.scrollIntoView({block:'nearest',inline:'nearest'});root.querySelector<HTMLElement>('#grid-scroll')!.focus({preventScroll:true});
    };
    field('membership-panel').querySelector('tbody')!.onclick=visitGap;
    field('membership-panel').querySelector('tbody')!.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&!(e.target as HTMLElement).closest('input,button')){e.preventDefault();visitGap(e);}};
    field<HTMLInputElement>('membership-all').onchange=e=>{selectedGaps.clear();if((e.target as HTMLInputElement).checked)gaps.forEach(gap=>selectedGaps.add(gapId(gap)));paintGaps();};
    field<HTMLButtonElement>('membership-scan').onclick=scanGaps;
    field<HTMLButtonElement>('membership-previous').onclick=()=>{gapPage--;paintGaps();};
    field<HTMLButtonElement>('membership-next').onclick=()=>{gapPage++;paintGaps();};
    field<HTMLButtonElement>('membership-convert').onclick=()=>{
      const chosen=gaps.filter(gap=>selectedGaps.has(gapId(gap)));
      const ok=mutate('Convert sheet rows/columns to table',()=>{
        if(generation!==gapGeneration)throw Error('The workbook changed. Scan again before converting.');
        for(const tableId of new Set(chosen.map(gap=>gap.table))){
          const table=allTables(book).find(t=>t.id===tableId)!,s=allSheets(book).find(s=>s.id===table.sheet)!;
          const columns=chosen.filter(gap=>gap.table===tableId&&gap.axis==='column').map(gap=>gap.member),rows=chosen.filter(gap=>gap.table===tableId&&gap.axis==='row').map(gap=>gap.member);
          if(columns.length)addTableColumns(book,s,table,columns);if(rows.length)addTableRows(book,s,table,rows);
        }
      });
      if(ok){scanGaps();field('membership-feedback').textContent=`Converted ${chosen.length} row/column memberships.`;}
      else{field('membership-feedback').textContent=error;field('membership-feedback').classList.add('bad');field('membership-feedback').setAttribute('role','alert');}
    };
    const mode=(membership:boolean)=>{
      for(const id of ['text-tab','membership-tab']){const tab=field<HTMLButtonElement>(id),selected=id===(membership?'membership-tab':'text-tab');tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;}
      field('find-controls').setAttribute('aria-labelledby','text-tab');
      for(const el of d.querySelectorAll<HTMLElement>('.find-controls,.find-results-panel,#find-feedback,.find-actions'))el.hidden=membership;
      field('membership-panel').hidden=!membership;
      if(membership)scanGaps();else paint();
    };
    const syncScope=()=>{const count=scopes.filter(s=>s.checked).length;all.checked=count===scopes.length;all.indeterminate=count>0&&count<scopes.length;field<HTMLSelectElement>('find-within').value=all.checked?'workbook':'selected';within.refresh();};
    all.onchange=()=>{scopes.forEach(s=>s.checked=all.checked);syncScope();draw();};
    scopes.forEach(s=>s.onchange=()=>{syncScope();draw();});
    field<HTMLSelectElement>('find-within').onchange=e=>{const workbook=(e.target as HTMLSelectElement).value==='workbook';scopes.forEach(s=>s.checked=workbook||s.value===sheetId);syncScope();draw();};
    for(const id of ['find-case','find-entire'])field<HTMLInputElement>(id).onchange=()=>draw();
    field<HTMLInputElement>('find-first-column').onchange=()=>{painted='';paint();};
    input.oninput=()=>{
      clearTimeout(searchTimer);searchVersion++;previewObserver?.disconnect();
      matches=[];active=undefined;resultPage=0;replaced.clear();feedback('');searching=!!input.value;painted='';paint();
      if(input.value)searchTimer=setTimeout(()=>{void draw();},150);
    };input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(searchTimer!==undefined){clearTimeout(searchTimer);searchTimer=undefined;void draw().then(complete=>{if(complete)next();});}else next();}};
    field<HTMLButtonElement>('find-next').onclick=next;field<HTMLButtonElement>('find-all').onclick=()=>draw();
    field<HTMLButtonElement>('find-previous-page').onclick=()=>{resultPage--;paint();field('find-results').scrollTop=0;};
    field<HTMLButtonElement>('find-next-page').onclick=()=>{resultPage++;paint();field('find-results').scrollTop=0;};
    const result=(e:Event)=>{const row=(e.target as HTMLElement).closest<HTMLElement>('[data-find-match]');if(row)go(Number(row.dataset.findMatch));};
    field('find-results').onclick=result;field('find-results').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();result(e);}};
    field<HTMLButtonElement>('text-tab').onclick=()=>mode(false);field<HTMLButtonElement>('membership-tab').onclick=()=>mode(true);
    d.querySelector<HTMLElement>('.find-tabs')!.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const membership=e.key==='ArrowRight'||e.key==='End';mode(membership);field(membership?'membership-tab':'text-tab').focus();}};
    mode(false);syncScope();draw();input.focus();
  });
}
function download(name:string,data:string|Blob|Uint8Array,type='application/json',withoutBlob=false):void {
  if(withoutBlob&&data instanceof Blob)throw Error('The saved binary file could not be read. No download was started.');
  const objectURL=data instanceof Blob,url=typeof data==='string'?`data:${type};charset=utf-8,${encodeURIComponent(data)}`:data instanceof Uint8Array?`data:${type};base64,${bytes64(data)}`:URL.createObjectURL(data),a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);
  try{a.click();}finally{a.remove();if(objectURL)setTimeout(()=>URL.revokeObjectURL(url),60000);}
}
function downloadNamedBackup(data:string|Blob,capturedAt:Date,title='Download full backup'):void{
  if(!Number.isFinite(capturedAt.getTime())){flash(Error('The backup capture time is invalid. No backup was downloaded.'));return;}
  openNamedBackupDownload(fullBackupHost(),async()=>({data}),{capturedAt,title,existing:true});
}
async function exportBackup():Promise<void> {
  const host=fullBackupHost();
  openNamedBackupDownload(host,async withoutPhotos=>{
    const backup=await host.capture(true,withoutPhotos);
    if(!backup.data)throw Error('The prepared current backup has no verified text representation.');
    return{data:new TextDecoder().decode(backup.data),warning:backup.missingPhotos?.length?`${backup.missingPhotos.length} photo originals are not included. Their references remain in the native missing-photo manifest; this is an incomplete photo backup.`:undefined};
  });
}
function captureLocalBackup():{state:LocalState;photos:PhotoBlob[];recovery:NonNullable<Backup['recovery']>}{
  const capturedAt=new Date().toISOString(),localSaveConfirmed=!store?.connectionError&&savedGeneration===generation&&!pendingPhotoBlobs.size&&draft===undefined&&!appendDraft;
  const captured={...state,book:clone(book),pending:clone(state.pending)};
  if(!localSaveConfirmed)captured.pending.push({id:uid(),label:'Unsaved edits included in emergency backup',time:capturedAt});
  const s=sheet(),recovery:NonNullable<Backup['recovery']>={capturedAt,localSaveConfirmed};
  if(draft!==undefined)recovery.editor={sheet:s.id,row:s.rows[selected.r]?.id??`index:${selected.r}`,column:s.columns[selected.c]?.id??`index:${selected.c}`,text:draft,literal:draftLiteral};
  if(appendDraft)recovery.newOption=clone(appendDraft);
  return{state:captured,photos:[...pendingPhotoBlobs.values()],recovery};
}
function fullBackupHost():FullBackupHost{
  const replacementSession=captureNutritionSession();
  return{
    store,dialog,connection:()=>({config:state.sync,token}),capture:(allowMissingPhotos,withoutPhotos)=>{
      const captured=captureLocalBackup();
      return prepareCurrentFullBackup(store,captured.state,allowMissingPhotos,{photos:captured.photos,recovery:captured.recovery,withoutPhotos});
    },
    current:()=>`${state.version}:${generation}:${book.id}`,download:(name,data,withoutBlob)=>download(name,data,'application/json',withoutBlob),
    async run<T>(operation:()=>Promise<T>,saveCurrent=false):Promise<T>{
      if(!saveCurrent)return operation();
      if(busy||privateSyncFlight||comparisonActive||privateCopyOpen)throw Error('Wait for the current save, sync or comparison to finish before backing up or restoring.');
      if(saveCurrent){
        if(!commitDraft())throw Error('Finish the current cell edit before continuing.');
        if(mealPanel?.tableMode&&!mealPanel.commit())throw Error('Finish the Meal log edit before continuing.');
      }
      const previous=status;busy=true;clearTimeout(privateSyncTimer);renderStatus();
      try{
        if(saveCurrent){
          await navigationSaving;await flush();
          if(savedGeneration!==generation)throw Error('Local save failed. No full backup or restore was started.');
        }
        return await operation();
      }finally{busy=incomingPublicationFailed;if(!incomingPublicationFailed)status=previous;renderStatus();schedulePrivateSync();}
    },
    async restore(backup){
      let committed=false;
      try{
        await replaceNutritionWorkbook(replacementSession,()=>store.restore(normalizedBackup(backup),state.version),()=>{
          committed=true;token='';adoptSavedWorkbook();
          channel?.postMessage({version:state.version});render();
        });
      }catch(cause){
        if(!committed)throw cause;
        incomingPublicationFailed=true;busy=true;root.inert=true;token='';clearTimeout(saveTimer);clearTimeout(privateSyncTimer);
        status='Backup restored locally - view refresh failed; editing paused';
        throw Error('The selected backup was restored, but the view could not refresh. The previous workbook remains in Recovery. Editing is paused; preserve any unsaved work before reopening this page.',{cause});
      }
    },
  };
}
async function openIndependentRecovery(startup:boolean,initial?:LocalRecoveryCopy[]):Promise<void>{
  const d=dialog('Independent local recovery copies','<p>These copies use a separate browser database. They preserve available original files, photos, Undo and saved comparisons, but can still be lost if all site data is cleared or evicted. Download an external backup as well.</p><label>Recovery copy<select data-independent-copy></select></label><p data-independent-status role="status"></p><p data-independent-error role="alert" hidden></p><div class="button-row"><button type="button" class="primary" data-independent-restore>Recover selected copy</button><button type="button" data-independent-download>Download workbook backup</button><button type="button" data-independent-retry>Retry independent capture</button></div>');
  const select=d.querySelector<HTMLSelectElement>('[data-independent-copy]')!,notice=d.querySelector<HTMLElement>('[data-independent-status]')!,failure=d.querySelector<HTMLElement>('[data-independent-error]')!;
  const restore=d.querySelector<HTMLButtonElement>('[data-independent-restore]')!,backup=d.querySelector<HTMLButtonElement>('[data-independent-download]')!,retry=d.querySelector<HTMLButtonElement>('[data-independent-retry]')!;
  let copies:LocalRecoveryCopy[]=[],running=false;
  const selectedCopy=()=>copies[Number(select.value)];
  const update=()=>{
    const copy=selectedCopy();
    select.disabled=running||!copies.length;restore.disabled=running||!startup||!copy?.complete;backup.disabled=running||!copy;retry.disabled=running||startup||!!store.connectionError;
    d.querySelector<HTMLButtonElement>('.close')!.disabled=running;
    notice.textContent=copy?`${copy.kind==='memory'?'Retained memory':'Saved database'} copy captured ${new Date(copy.updated).toLocaleString()}. ${copy.complete?'Recovery preserves Undo, saved comparisons and available attachments. Private sync starts paused.':'No complete saved checkpoint is available; only a workbook-only backup can be downloaded.'}${startup?' No existing workbook will be overwritten.':' The open workbook will not be replaced.'} ${workbookBackupContentsNotice} Those remain in independent recovery.`:'No independent workbook copies are available yet.';
  };
  const showError=(cause:unknown)=>{failure.hidden=false;failure.textContent=cause instanceof Error?cause.message:String(cause);};
  const load=async()=>{
    copies=await store.independentRecoveryCopies();select.replaceChildren();
    for(const [index,copy]of copies.entries()){
      const option=document.createElement('option');option.value=String(index);option.textContent=`${copy.kind==='memory'?'Retained memory':'Saved database'} — ${new Date(copy.updated).toLocaleString()}`;select.append(option);
    }
    update();
  };
  const run=async(action:()=>Promise<void>)=>{
    if(running)return;running=true;failure.hidden=true;update();
    try{await action();}catch(cause){showError(cause);}
    finally{running=false;if(d.isConnected)update();}
  };
  select.onchange=update;
  restore.onclick=()=>void run(async()=>{
    const copy=selectedCopy();if(!startup||!copy?.complete)throw Error('Choose a complete recovery copy on the empty-workbook startup screen.');
    await store.recoverIndependentCopy(copy);d.close();store.close();void start();
  });
  backup.onclick=()=>void run(async()=>{
    const copy=selectedCopy();if(!copy)throw Error('Choose an independent recovery copy.');
    const archive=await store.independentRecoveryBackup(copy),data=stringifyArchive(archive);
    d.close();
    openNamedBackupDownload({store,dialog,run:operation=>operation(),download:(name,data,withoutBlob)=>download(name,data,'application/json',withoutBlob)},async()=>({
      data,warning:!copy.complete?'Workbook-only rescue: original Excel files and unavailable photo bytes are omitted.':archive.missingPhotos?.length?`${archive.missingPhotos.length} photo originals are missing. Their references are retained.`:undefined,
    }),{capturedAt:new Date(copy.updated),existing:true,title:copy.complete?'Download recovered workbook backup':'Download recovered workbook-only backup'});
  });
  retry.onclick=()=>void run(async()=>{await store.retryIndependentRecovery();if(memoryRecoveryActive)await preserveRetainedMemory();await load();});
  d.addEventListener('cancel',event=>{if(running)event.preventDefault();});
  try{
    if(initial){copies=initial;for(const [index,copy]of copies.entries()){const option=document.createElement('option');option.value=String(index);option.textContent=`${copy.kind==='memory'?'Retained memory':'Saved database'} — ${new Date(copy.updated).toLocaleString()}`;select.append(option);}}
    else await load();
    const warning=store.recoveryError?.message||memoryRecoveryFailure;if(warning)showError(warning);
  }catch(cause){showError(cause);}
  finally{update();}
}
function openFile():void {
  const replacementSession=captureNutritionSession();
  dialog('Recovery',`<div class="menu file-menu"><button id="sync">Private GitHub sync</button><button id="upload-local" ${state.sync&&token?'':'disabled'}>Upload local data to GitHub</button><button id="compare-versions">Compare versions for merge conflict</button><button id="backup">Download independent full backup</button><button id="rename-workbook">Rename workbook</button><details class="file-imports"><summary>Import or restore</summary><label>Import Ingredients<input type="file" id="import-ingredients" accept=".xlsx"></label><label>Restore Fnt backup<input type="file" id="restore" accept=".json"></label><label>Replace workbook from Excel<input type="file" id="import" accept=".xlsx"></label></details><div class="file-actions" id="file-recovery-actions"><button id="history">Recovery checkpoints</button><button id="persist">Request persistent browser storage</button>${book.importReport?'<button id="original">Download unchanged original XLSX</button>':''}</div></div><p id="storage-info" class="muted" role="status"></p>`,d=>{
    d.classList.add('file-dialog');
    const backupActions=[
      ['Upload current full backup to GitHub',()=>openFullBackupUpload(fullBackupHost(),'current')],
      ['Upload backup file to GitHub',()=>openFullBackupUpload(fullBackupHost(),'file')],
      ['Restore a full backup from GitHub',()=>openGitHubBackupRestore(fullBackupHost())],
    ] as const;
    const independent=document.createElement('button');independent.textContent='Independent local recovery copies';
    independent.onclick=()=>{d.close();void openIndependentRecovery(false);};
    d.querySelector('#history')!.after(independent);
    let previous=d.querySelector('#backup')!;
    for(const [index,[label,action]]of backupActions.entries()){
      const button=document.createElement('button');button.textContent=label;button.onclick=()=>{d.close();action();};
      if(index===0)d.querySelector('#upload-local')!.before(button);
      else{previous.after(button);previous=button;}
    }
    const useLatest=document.createElement('button');useLatest.id='use-latest-github';useLatest.textContent='Use latest GitHub copy';
    useLatest.onclick=()=>{d.close();void openWorkbookCopy('replace-local');};
    const replaceGitHub=document.createElement('button');replaceGitHub.id='replace-github-copy';replaceGitHub.textContent='Replace GitHub with this copy';
    replaceGitHub.onclick=()=>{d.close();void openWorkbookCopy('replace-remote');};
    d.querySelector('#sync')!.after(useLatest,replaceGitHub);
    if(legacyPrivateSync()){
      const migrate=document.createElement('button');migrate.textContent='Use fnt-data.json on this device';
      migrate.onclick=()=>{d.close();void openWorkbookCopy('migrate-canonical');};replaceGitHub.after(migrate);
    }
    const recheck=document.createElement('button');recheck.id='recheck-sync';recheck.textContent='Recheck paused sync';
    recheck.disabled=!state.sync||!token||!(state.syncReview||state.syncPaused||privateSyncConflict);
    recheck.onclick=()=>{d.close();void recheckPausedSync();};
    d.querySelector('#compare-versions')!.after(recheck);
    const preserved=document.createElement('button');preserved.id='preserved-sync-reviews';preserved.textContent='Preserved paused reviews';
    preserved.onclick=()=>{d.close();void openPreservedSyncReviews();};recheck.after(preserved);
    d.querySelector<HTMLButtonElement>('#upload-local')!.onclick=()=>{d.close();openSnapshotUpload(openFile);};
    d.querySelector<HTMLButtonElement>('#compare-versions')!.onclick=()=>{d.close();openComparison();};
    d.querySelector<HTMLButtonElement>('#rename-workbook')!.onclick=()=>{d.close();askText('Rename workbook',book.title,name=>mutateMetadata('Rename workbook',()=>{book.title=name;},[['title']],false,false));};
    const sheetsLabel=document.createElement('label'),sheetsInput=document.createElement('input');
    sheetsLabel.textContent='Add sheets from Excel (review connections first)';sheetsInput.type='file';sheetsInput.id='import-sheets';sheetsInput.accept='.xlsx';sheetsLabel.append(sheetsInput);
    d.querySelector('#import-ingredients')!.closest('label')!.after(sheetsLabel);
    sheetsInput.onchange=async()=>{
      const file=sheetsInput.files?.[0];if(!file)return;
      if(!checkNutritionSession(replacementSession))return;
      if(busy||draft!==undefined||appendDraft||colorPicker?.pending){flash('Finish the current edit or save before reviewing sheet additions.');return;}
      busy=true;status='Reviewing sheet additions - no Fnt data changed';renderStatus();
      try{
        await flush();if(savedGeneration!==generation)throw Error('Save failed. Sheet import cancelled.');
        const {reviewSheetImport}=await import('./sheets-import-ui');d.close();
        await reviewSheetImport(file,{book,version:state.version,current:()=>({book,version:state.version}),dialog,busy:value=>{busy=value;renderStatus();},closed:()=>{status='Sheet import review closed';renderStatus();},error:flash,
          apply:async(stage,attached,expected)=>{
            let committed=false;
            try{
              assertNutritionSession(replacementSession);
              if(state.version!==expected||book.revision!==stage.expected.revision||draft!==undefined||appendDraft||colorPicker?.pending||savedGeneration!==generation)throw Error('Fnt data changed since review. Review the file again; nothing was imported.');
              const durable=await store.load();
              if(!durable||durable.version!==expected)throw Error('Another tab changed Fnt data. Review the latest saved data before importing.');
              const before=await store.backup(durable),previousHistory=await store.undoHistory(expected,book.id)??{undo:[],redo:[]},original=before.originals.find(original=>original.data===attached.data)??attached;
              if(state.version!==expected||book.revision!==stage.expected.revision||savedGeneration!==generation)throw Error('Fnt data changed while preserving recovery. Nothing was imported.');
              const incoming=stage.book,history=appendCommittedUndoHistory(previousHistory,structuralUndo(book,incoming));
              await replaceNutritionWorkbook(replacementSession,()=>store.save(incoming,expected,'Add Excel sheets',true,original,{recoveryArchive:stringifyArchive({...before,undoHistory:previousHistory}),undoHistory:history}),()=>{
                committed=true;adoptSavedWorkbook(stage.additions[0].sheet,history);
                status=`Added ${stage.additions.length} sheets - full recovery saved; existing sync settings retained`;
                channel?.postMessage({version:state.version});render();
              });
            }catch(error){status=committed?'Sheet additions saved, but their view could not refresh - inspect recovery before retrying':'Sheet additions not applied';throw error;}
          }});
      }catch(error){status='Sheet review failed - Fnt data unchanged';flash(error);}
      finally{busy=false;renderStatus();}
    };
    const masterLabel=document.createElement('label'),masterInput=document.createElement('input');
    masterLabel.textContent='Review Master import (no changes until approved)';masterInput.type='file';masterInput.id='import-master';masterInput.accept='.xlsx';masterLabel.append(masterInput);
    d.querySelector('#import-ingredients')!.closest('label')!.after(masterLabel);
    masterInput.onchange=async()=>{
      const file=masterInput.files?.[0];if(!file)return;
      if(!checkNutritionSession(replacementSession))return;
      if(busy||draft!==undefined||appendDraft||colorPicker?.pending){flash('Finish the current edit or save before reviewing Master import.');return;}
      busy=true;status='Reviewing Master locally - no workbook changes are being applied';renderStatus();
      let expected=state.version,revision=book.revision;
      try{
        await flush();if(savedGeneration!==generation)throw Error('Save failed. Master review cancelled.');
        expected=state.version;revision=book.revision;
        const [{importXlsx},{stageMasterImport}]=await Promise.all([import('./xlsx'),import('./master-import')]);
        const source=await importXlsx(await file.arrayBuffer(),file.name,{sheets:['Master']});
        if(source.nativeBackup)throw Error('Restore a native Fnt snapshot instead of reimporting its Master identities.');
        const stage=stageMasterImport(book,source.book);
        if(state.version!==expected||book.revision!==revision)throw Error('The workbook changed during review. Select the file again to create a fresh preflight.');
        status=stage.conflicts.length?'Master staged - review required; no changes applied':'Master preflight ready - no changes applied';
        let page=0;
        const show=()=>{
          const count=stage.conflicts.length,entries=stage.conflicts.slice(page*25,(page+1)*25);
          dialog('Master import review',`<p>${stage.source.records} records; ${stage.source.formulas} formulas retained. ${stage.summary.unique} unique Food matches eligible for linking, ${stage.summary.manual} manual inputs kept as typed, ${stage.summary.ambiguous} ambiguous inputs, ${stage.summary.sourceReview} inputs awaiting source or nutrition review.</p><p><strong>No workbook changes have been applied.</strong> ${count?`${count} unresolved decisions block the entire import. Resolve source identity and record conflicts before importing; no first-match or static-list fallback is used.`:'The preflight is conflict-free. Applying adds Master without replacing existing sheets and creates a full pre-import recovery archive.'}</p><div id="master-conflicts">${entries.map(entry=>`<details><summary>${esc(entry.kind)}: ${esc(entry.message)}</summary><p>${esc(entry.locations.join(', ')||'Source-level decision')}</p>${entry.candidates.map(candidate=>`<p>${esc(candidate.label)}<br><small>${esc([candidate.table,candidate.row,candidate.column].filter(Boolean).join(' / '))}</small></p>`).join('')}</details>`).join('')}</div><div class="menu"><button id="master-previous" ${page===0?'disabled':''}>Previous decisions</button><span>Page ${page+1} of ${Math.max(1,Math.ceil(count/25))}</span><button id="master-next" ${(page+1)*25>=count?'disabled':''}>Next decisions</button><button id="master-download">Download private review report</button>${stage.prepared?'<button id="master-apply" class="primary">Apply reviewed Master import</button>':''}</div>`,review=>{
            review.querySelector<HTMLButtonElement>('#master-previous')!.onclick=()=>{page--;show();};
            review.querySelector<HTMLButtonElement>('#master-next')!.onclick=()=>{page++;show();};
            review.querySelector<HTMLButtonElement>('#master-download')!.onclick=()=>download('master-import-private-review.json',JSON.stringify({format:'fnt-master-import-preflight',version:1,importApplied:false,stateVersion:expected,sourceFile:file.name,...stage,prepared:undefined},null,2));
            const apply=review.querySelector<HTMLButtonElement>('#master-apply');
            if(apply)apply.onclick=async()=>{
              if(busy||!stage.prepared)return;
              busy=true;renderStatus();let committed=false;
              try{
                assertNutritionSession(replacementSession);
                if(state.version!==expected||book.revision!==revision||draft!==undefined||appendDraft)throw Error('The workbook changed since preflight. Review the file again; nothing was imported.');
                const durable=await store.load();
                if(!durable||durable.version!==expected)throw Error('Another tab changed this workbook. Review the latest saved data before importing.');
                const before=await store.backup(durable),previousHistory=await store.undoHistory(expected,book.id)??{undo:[],redo:[]},original=before.originals.find(original=>original.data===source.original.data)??source.original;
                const incoming=stage.prepared.book,targetSheet=stage.prepared.sheet;
                incoming.importReport??={...source.book.importReport!,originalId:original.id};
                const history=appendCommittedUndoHistory(previousHistory,structuralUndo(book,incoming));
                await replaceNutritionWorkbook(replacementSession,()=>store.save(incoming,expected,'Master import',true,original,{localOnly:true,recoveryArchive:stringifyArchive({...before,undoHistory:previousHistory}),undoHistory:history}),()=>{
                  committed=true;
                  token='';adoptSavedWorkbook(targetSheet,history);
                  status=`Imported ${stage.source.records} Master records - recovery saved; sync disconnected`;
                  channel?.postMessage({version:state.version});render();review.close();
                });
              }catch(error){status=committed?'Master saved, but its view could not refresh - inspect recovery before retrying':'Master import not applied';flash(error);}
              finally{busy=false;renderStatus();}
            };
          });
        };
        show();
      }catch(error){status='Master review failed - workbook unchanged';flash(error);}
      finally{busy=false;renderStatus();}
    };
    const mealsLabel=document.createElement('label'),mealsInput=document.createElement('input');
    mealsLabel.textContent='Import Meals and link matching Ingredients';mealsInput.type='file';mealsInput.id='import-meals';mealsInput.accept='.xlsx';mealsLabel.append(mealsInput);d.querySelector('#import-ingredients')!.closest('label')!.after(mealsLabel);
    const mealsNote=document.createElement('p');mealsNote.className='muted';mealsNote.textContent='Meals import adds a separate sheet, retains the previous Meals table as Meals_PreImport, preserves formulas and manual nutrition, and links ingredient labels to the first case-insensitive match from the top of Ingredients. Unmatched text stays manual. A full recovery copy is saved and sync is disconnected.';mealsLabel.after(mealsNote);
    const importMeals=async(file?:File)=>{
      if(!checkNutritionSession(replacementSession))return;
      if(busy){flash('Wait for the current save or import.');return;}if(!commitDraft())return;
      busy=true;status='Importing Meals locally - existing sheets and manual nutrition will be retained';renderStatus();
      try{
        await flush();if(savedGeneration!==generation)throw Error('Save failed. Meals import cancelled.');
        const before=await store.backup({...state,book:clone(book)}),attached=before.originals.find(original=>original.id===book.importReport?.originalId);
        if(!file&&(!attached||attached.omitted))throw Error('The original Excel source is not included in full backups. Select a local XLSX file.');
        const bytes=file?await file.arrayBuffer():Uint8Array.from(atob(attached!.data),c=>c.charCodeAt(0)).buffer;
        const [{importXlsx},{mergeMeals}]=await Promise.all([import('./xlsx'),import('./meals-import')]);
        const source=await importXlsx(bytes,file?.name??attached!.name,{sheets:['Meals']});
        if(source.nativeBackup)throw Error('Restore a Fnt snapshot as a workbook rather than importing its Meals identities again.');
        const original=before.originals.find(original=>original.data===source.original.data)??source.original;
        if(source.book.importReport)source.book.importReport.originalId=original.id;
        const result=mergeMeals(book,source.book);
        result.book.importReport??=source.book.importReport;
        await replaceNutritionWorkbook(replacementSession,()=>store.save(result.book,state.version,'Meals import',true,original,{localOnly:true,recoveryArchive:stringifyArchive(before)}),()=>{
          token='';adoptSavedWorkbook(result.sheet);selected={r:sheet().rows.findIndex(row=>row.id===allTables(book).find(table=>table.id===result.table)!.header)+1,c:0};anchor={...selected};scrollTarget=selected.r;
          status=`Imported ${result.rows} Meals records; ${result.linked} ingredients linked; ${result.unmatched} unmatched labels retained - sync disconnected`;
          channel?.postMessage({version:state.version});render();d.close();
        });
      }catch(e){status='Meals import failed - previous workbook retained';flash(e);}
      finally{busy=false;renderStatus();}
    };
    mealsInput.onchange=()=>{if(mealsInput.files?.[0])void importMeals(mealsInput.files[0]);};
    if(book.importReport){const attachedMeals=document.createElement('button');attachedMeals.id='import-attached-meals';attachedMeals.textContent='Import Meals from attached original XLSX';attachedMeals.onclick=()=>void importMeals();mealsLabel.before(attachedMeals);}
    const localContext=document.createElement('p');
    localContext.id='browser-workbook';localContext.className='muted';
    localContext.textContent=`This browser: ${location.origin} — ${state.sync?'private sync configured':'local only'}.`;
    d.querySelector('.menu')!.before(localContext);
    if(import.meta.env.PROD){
      const published=document.createElement('button');published.textContent='Load published testing workbook';
      d.querySelector('#file-recovery-actions')!.append(published);
      published.onclick=()=>{d.close();confirmAction('Load published testing workbook','Your current workbook and original attachments will be preserved in a full recovery checkpoint before loading the published testing snapshot.',()=>{
        void(async()=>{busy=true;renderStatus();try{
          assertNutritionSession(replacementSession);
          await flush();if(savedGeneration!==generation)throw Error('Save failed. Published workbook was not loaded.');
          const snapshot=await loadPublishedTesting(),before=await store.backup({...state,book:clone(book)});
          await replaceNutritionWorkbook(replacementSession,()=>store.save(migrateDropdownData(snapshot.book).book,state.version,'Load published testing workbook',true,undefined,{localOnly:true,recoveryArchive:stringifyArchive(before),publishedSnapshot:snapshot.id,originals:snapshot.originals,photos:snapshot.photos}),()=>{
            token='';rememberPrivateSync=false;clearTimeout(privateSyncTimer);privateSyncDue=0;adoptSavedWorkbook();status='Published testing workbook saved in this browser';channel?.postMessage({version:state.version});render();
            if(snapshot.missingPhotos?.length)flash(`${snapshot.missingPhotos.length} published photo originals are unavailable. Their references were retained; no image bytes were invented or recovered from another device.`);
          });
        }catch(e){flash(e);}finally{busy=false;renderStatus();}})();
      });};
    }
    const exportButton=document.createElement('button');exportButton.textContent='Export Excel projection + embedded Fnt archive';d.querySelector('#backup')!.after(exportButton);
    const recoveryLabel=document.createElement('label');recoveryLabel.textContent='Recover embedded Fnt snapshot (ignores external Excel edits)';
    const recoveryInput=document.createElement('input');recoveryInput.type='file';recoveryInput.id='recover-xlsx';recoveryInput.accept='.xlsx';recoveryLabel.append(recoveryInput);d.querySelector('#restore')!.closest('label')!.after(recoveryLabel);
    exportButton.onclick=()=>{
      d.close();dialog('Export XLSX locally',`<p>The Excel view contains supported cells, formulas, tables, formatting, dropdowns, links, notes and outlines. It is <strong>not a full recreation of original Excel presentation</strong>: charts, merged layouts, rich text, themes, print settings, conditional formatting and totals metadata remain in available archived originals.</p><p>The embedded native archive retains Fnt identities, exact record bindings, manual overrides, groups, pending operations and available original file bytes. Unchanged exports roundtrip exactly in Fnt. External Excel edits/metadata removal are detected, not silently overwritten by the snapshot.</p><p><strong>Native backups remain authoritative.</strong> Keep a separate .fnt.json backup; other apps can discard embedded metadata. The export includes private data, even sheets not imported into the grid. Nothing is uploaded. Excel must recalculate formula results. Preparation freezes current memory without requiring local saving; uncommitted text is retained as recovery notes.</p><label class="inline"><input type="checkbox" data-xlsx-workbook-only>Workbook-only rescue: bypass local storage and omit photo originals and original Excel files</label><button id="export-xlsx" class="primary">Prepare private XLSX</button><button type="button" data-xlsx-download hidden>Download prepared XLSX</button><p role="status" data-xlsx-status></p><p role="alert" data-xlsx-error hidden></p>`,modal=>{
        const prepare=modal.querySelector<HTMLButtonElement>('#export-xlsx')!,save=modal.querySelector<HTMLButtonElement>('[data-xlsx-download]')!,only=modal.querySelector<HTMLInputElement>('[data-xlsx-workbook-only]')!,notice=modal.querySelector<HTMLElement>('[data-xlsx-status]')!,failure=modal.querySelector<HTMLElement>('[data-xlsx-error]')!;
        only.onchange=()=>{save.hidden=true;save.onclick=null;};
        modal.querySelector<HTMLButtonElement>('#export-xlsx')!.onclick=async()=>{
          prepare.disabled=true;only.disabled=true;save.hidden=true;save.onclick=null;failure.hidden=true;notice.textContent='Preparing XLSX from frozen current memory; local saving is not required...';
          try{
            const captured=captureLocalBackup(),backup=await prepareWithDeadline(()=>only.checked?Promise.resolve(workbookOnlyBackup(captured.state)):store.backup(captured.state,captured.photos,{exact:true}));
            backup.recovery=captured.recovery;
            const {exportXlsx}=await import('./xlsx-export'),bytes=await exportXlsx(backup),name=captured.state.book.title.replace(/[\\/:*?"<>|]/g,'-')+'-fnt-export.xlsx';
            const warning=`${backup.originals.some(original=>original.omitted)?' Original Excel file bytes are omitted.':''}${backup.missingPhotos?.length?` ${backup.missingPhotos.length} photo originals are missing; their references are retained.`:''}`;
            save.hidden=false;save.onclick=()=>{try{download(name,bytes,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');notice.textContent='Sent the prepared XLSX to your browser. Confirm the file in Downloads; browser saving is not confirmed by the app.'+warning;}catch(cause){failure.hidden=false;failure.textContent=cause instanceof Error?cause.message:String(cause);}};
            notice.textContent='Prepared from frozen current memory. Choose Download prepared XLSX for a direct device download.'+warning;
          }catch(e){failure.hidden=false;failure.textContent=(e instanceof Error?e.message:String(e))+' No file was downloaded. Workbook-only rescue bypasses local attachment storage.';notice.textContent='XLSX preparation failed. Current memory is unchanged.';}
          finally{prepare.disabled=false;only.disabled=false;}
        };
      });
    };
    d.querySelector<HTMLButtonElement>('#backup')!.onclick=()=>{void exportBackup();};
    const originalButton=d.querySelector<HTMLButtonElement>('#original');if(originalButton)originalButton.onclick=async()=>{
      try{
        const original=(await prepareWithDeadline(()=>store.originals())).find(o=>o.id===book.importReport!.originalId);if(!original||original.omitted)throw Error('The original Excel file is unavailable on this device. New full backups do not contain it; use your separately saved original file.');
        const bytes=Uint8Array.from(atob(original.data),c=>c.charCodeAt(0));
        dialog('Download unchanged original XLSX','<p>The original file is prepared unchanged. Choose Download original XLSX to start the device download.</p><button type="button" class="primary" data-original-download>Download original XLSX</button>',prepared=>{
          prepared.querySelector<HTMLButtonElement>('[data-original-download]')!.onclick=()=>{try{download(original.name,bytes,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');}catch(cause){flash(cause);}};
        });
      }catch(e){flash(e);}
    };
    d.querySelectorAll<HTMLInputElement>('#restore,#recover-xlsx').forEach(input=>input.onchange=async e=>{
      const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;
      if(!checkNutritionSession(replacementSession))return;
      if(busy||!commitDraft())return;busy=true;status='Restoring locally - sync will be disconnected';renderStatus();
      try{
        await flush();if(savedGeneration!==generation)throw Error('Save failed. Restore cancelled.');
        const backup=input.id==='recover-xlsx'?await (await import('./xlsx')).recoverXlsxBackup(await file.arrayBuffer()):parseArchive(await file.text()) as Backup;
        await replaceNutritionWorkbook(replacementSession,()=>store.restore(normalizedBackup(backup),state.version),()=>{
          token='';adoptSavedWorkbook();status='Restored locally - sync disconnected; full pre-restore archive in recovery'+(backup.missingPhotos?.length?`; restored archive excludes ${backup.missingPhotos.length} photo originals - check the photo gallery`: '');channel?.postMessage({version:state.version});render();d.close();
        });
      }catch(e){status='Restore failed - previous workbook retained';flash(e);}
      finally{busy=false;renderStatus();}
    });
    d.querySelector<HTMLInputElement>('#import')!.onchange=async e=>{
      const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;
      if(!checkNutritionSession(replacementSession))return;
      if(busy||!commitDraft())return;busy=true;status='Importing locally - do not close this tab';renderStatus();
      try{
        await flush();if(savedGeneration!==generation)throw Error('Save failed. Import cancelled.');
        const recovery=stringifyArchive(await store.backup({...state,book:clone(book)}));
        const {importXlsx}=await import('./xlsx');const result=await importXlsx(await file.arrayBuffer(),file.name);
        await replaceNutritionWorkbook(replacementSession,()=>result.nativeBackup?store.restore(normalizedBackup(result.nativeBackup),state.version):store.save(migrateDropdownData(result.book).book,state.version,'Excel import',true,result.original,{localOnly:true,recoveryArchive:recovery}),()=>{
          token='';adoptSavedWorkbook();status='Imported locally - sync disconnected; compatibility review required';channel?.postMessage({version:state.version});render();d.close();
        });
      }catch(e){status='Import failed - previous workbook retained';flash(e);}finally{busy=false;renderStatus();}
    };
    d.querySelector<HTMLInputElement>('#import-ingredients')!.onchange=async e=>{
      const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;
      if(!checkNutritionSession(replacementSession))return;
      if(busy){flash('Wait for the current save or import.');return;}
      if(!commitDraft())return;
      busy=true;status='Importing Ingredients locally - other sheets will be retained';renderStatus();
      try{
        await flush();if(savedGeneration!==generation)throw Error('Save failed. Import cancelled.');
        const beforeImport=await store.backup({...state,book:clone(book)}),recovery=stringifyArchive(beforeImport);
        const [{importXlsx},{mergeIngredients}]=await Promise.all([import('./xlsx'),import('./ingredients-import')]);
        const source=await importXlsx(await file.arrayBuffer(),file.name);
        if(source.nativeBackup)throw Error('This is a Fnt snapshot with existing identities. Restore/replace it as a workbook instead of appending it as an independent Ingredients source.');
        const attached=beforeImport.originals.find(original=>original.data===source.original.data);
        if(attached&&allTables(book).some(t=>t.name.toLowerCase()==='ingredients'))throw Error('This unchanged source file is already attached locally. Import cancelled to avoid duplicate records; delete Ingredients to recreate it, use recovery, or select an updated source file deliberately.');
        if(attached){
          source.original=attached;
          if(source.book.importReport)source.book.importReport.originalId=attached.id;
        }
        const result=mergeIngredients(book,source.book);
        await replaceNutritionWorkbook(replacementSession,()=>store.save(result.book,state.version,'Ingredients import',true,source.original,{localOnly:true,recoveryArchive:recovery}),()=>{
          token='';adoptSavedWorkbook(result.sheet);selected={r:1,c:0};anchor={...selected};
          status=`Imported ${result.rows} Ingredients records locally; ${result.retainedRows} existing records retained; ${result.linkedDropdownCells} DD cells linked - sync disconnected`;
          channel?.postMessage({version:state.version});
          render();d.close();
        });
      }catch(e){status='Ingredients import failed - previous workbook retained';flash(e);}
      finally{busy=false;renderStatus();}
    };
    d.querySelector<HTMLButtonElement>('#history')!.onclick=()=>{d.close();void openHistory();};
    d.querySelector<HTMLButtonElement>('#sync')!.onclick=()=>{d.close();openSync();};
    const persist=d.querySelector<HTMLButtonElement>('#persist')!,info=d.querySelector<HTMLParagraphElement>('#storage-info')!;
    persist.onclick=async()=>{
      persist.disabled=true;info.textContent='Requesting persistent browser storage…';
      try{
        if(!navigator.storage?.persist)throw Error('Persistent storage requests are not supported by this browser. Download backups regularly.');
        const ok=await navigator.storage.persist();
        info.textContent=ok?'Persistent storage granted. Still keep independent backups.':'Browser did not grant persistent storage. Download backups regularly.';
      }catch(e){info.textContent=e instanceof Error?e.message:String(e);flash(e);}
      finally{persist.disabled=false;}
    };
  });
}
async function openHistory():Promise<void> {
  const replacementSession=captureNutritionSession();
  try{
    const history=await store.historyEntries();
    dialog('Recovery checkpoints',`<div class="menu">${history.map((h,i)=>`<div><button data-checkpoint="${i}">${esc(h.label)}<small>${esc(h.time)}</small></button>${h.backup?`<button data-recovery-backup="${i}">Download full recovery archive</button>`:''}</div>`).join('')||'<p>No checkpoints yet.</p>'}</div>`,d=>{
      d.querySelectorAll<HTMLButtonElement>('[data-recovery-backup]').forEach(el=>el.onclick=()=>{const checkpoint=history[Number(el.dataset.recoveryBackup)];downloadNamedBackup(checkpoint.backup!,new Date(checkpoint.time),'Download full recovery archive');});
      d.querySelectorAll<HTMLButtonElement>('[data-checkpoint]').forEach(el=>el.onclick=async()=>{
        if(!checkNutritionSession(replacementSession))return;
        if(busy||!commitDraft())return;busy=true;status='Restoring checkpoint locally';renderStatus();
        try{
          await flush();if(savedGeneration!==generation)throw Error('Save failed. Restore cancelled.');
          const checkpoint=history[Number(el.dataset.checkpoint)];
          let backup:Backup;
          if(checkpoint.backup)backup=await readArchive(checkpoint.backup) as Backup;
          else{
            const saved=await store.readCheckpoint(checkpoint.id);
            if(!saved)throw Error('Selected checkpoint is unavailable. Nothing was replaced.');
            backup=await store.backup({...state,book:saved.book});
          }
          await replaceNutritionWorkbook(replacementSession,()=>store.restore(normalizedBackup(backup),state.version),()=>{
            token='';adoptSavedWorkbook();status='Checkpoint restored locally - sync disconnected; full pre-restore archive in recovery'+(backup.missingPhotos?.length?`; restored archive excludes ${backup.missingPhotos.length} photo originals - check the photo gallery`: '');channel?.postMessage({version:state.version});render();d.close();
          });
        }catch(e){status='Checkpoint restore failed - previous workbook retained';flash(e);}
        finally{busy=false;renderStatus();}
      });
    });
  }catch(e){flash(e);}
}
function openEmergencyRemoteReplacement():void{
  if(busy||comparisonActive||privateCopyOpen){flash('Close the active comparison or replacement before replacing GitHub. Independent backups remain available.');return;}
  if(!commitDraft()||mealPanel?.tableMode&&!mealPanel.commit()){flash('The current editor could not be applied. Use an independent backup to retain its raw recovery notes before replacing GitHub.');return;}
  const captured=captureLocalBackup(),capturedGeneration=generation,localBook=book,configKey=JSON.stringify(state.sync),credential=token,session=captureNutritionSession();
  privateCopyOpen=true;busy=true;clearTimeout(privateSyncTimer);
  const release=()=>{privateCopyOpen=false;busy=incomingPublicationFailed;renderStatus();schedulePrivateSync();};
  const ensureReady=async()=>{
    assertNutritionSession(session);
    if(book!==localBook||generation!==capturedGeneration||JSON.stringify(state.sync)!==configKey||token!==credential)throw Error('Current local data or the connection changed. Read the copies again; this request will not replace GitHub.');
  };
  try{
    const surface=openPrivateWorkbook<PrivateWorkbookSource>({
      mode:'replace-remote',config:state.sync,fixedPath:state.sync?.path??canonicalWorkbookPath,
      dialog,ensureReady,
      credential:config=>sameGitHubDestination(state.sync,config)?credential||undefined:undefined,
      inspectRevision:readPrivateWorkbookMetadata,
      inspect:async(config,selectedToken)=>{
        const source=await readPrivateWorkbook(config,selectedToken);
        if(!sameGitHubDestination(source.config,config))throw Error('The exact selected GitHub workbook was not found. No different file will be used for replacement.');
        return source;
      },
      initialize:async(source,selectedToken,_action,_legacy,progress)=>{
        await ensureReady();
        const archive=workbookOnlyBackup({...captured.state,sync:source.config});
        const result=await replaceGitHubWorkbook(archive,source,selectedToken,backupIdentity('Before replacement'),{
          assertCurrent:ensureReady,
          canUpload:()=>surface.open&&book===localBook&&generation===capturedGeneration&&JSON.stringify(state.sync)===configKey&&token===credential,
          beforeUpload:async()=>{await ensureReady();privateReplacementUnconfirmed=true;},
          progress,
        });
        if(!result.confirmed)throw Error('GitHub replacement was not read-back verified. Check GitHub before retrying.');
        state={...state,syncPaused:true};
        status='GitHub replaced and read-back verified - automatic sync paused in this tab; local saving is not confirmed.';
        renderStatus();
      },
      opened:()=>renderStatus(),
    });
    surface.addEventListener('close',release,{once:true});
  }catch(cause){release();flash(cause);}
}
async function openWorkbookCopy(mode:PrivateWorkbookAction):Promise<void>{
  if(mode==='replace-remote'){openEmergencyRemoteReplacement();return;}
  if(busy||comparisonActive||privateCopyOpen){flash('Close the comparison and wait for the current operation before replacing a copy.');return;}
  const replacementSession=captureNutritionSession();
  if(legacyPrivateSync())mode='migrate-canonical';
  privateCopyOpen=true;
  clearTimeout(privateSyncTimer);
  let surface:HTMLDialogElement|undefined;
  let replacementCommitted=false;
  const pausePublication=(cause:unknown):Error=>{
    incomingPublicationFailed=true;busy=true;root.inert=true;token='';
    clearTimeout(saveTimer);clearTimeout(privateSyncTimer);
    status='GitHub copy saved locally - editing and autosave paused';
    return Error('The selected GitHub copy was saved locally, but refreshing the view failed. The saved copy was not rolled back; the previous local copy is retained in Recovery. Editing and autosave are paused. Preserve any unsaved work before reopening this page.',{cause});
  };
  const release=()=>{privateCopyOpen=false;busy=incomingPublicationFailed;renderStatus();schedulePrivateSync();};
  try{
    if(privateSyncFlight){status='Finishing current private sync before opening replacement controls...';renderStatus();}
    await privateSyncFlight;
    if(busy||comparisonActive)throw Error('The active operation changed. Close it before replacing a copy.');
    if(!commitDraft()){privateCopyOpen=false;return;}
    if(mealPanel?.tableMode&&!mealPanel.commit()){privateCopyOpen=false;return;}
    busy=true;clearTimeout(privateSyncTimer);
    await saving;await navigationSaving;
    if(mode!=='replace-local'){
      await flush();
      if(savedGeneration!==generation||pendingPhotoBlobs.size||navigationError)throw Error('Save all local edits, photos and navigation before replacing a copy.');
    }
    const capturedGeneration=generation,previousToken=token,previousConfig=state.sync?clone(state.sync):undefined,previousRemember=rememberPrivateSync,previousSyncPaused=!!state.syncPaused||!!state.syncReview,migrating=mode==='migrate-canonical';
    const previousReviewKey=`fnt-comparison:${book.id}`;
    if(migrating&&!legacyPrivateSync())throw Error('This device no longer has a legacy sync destination. Reopen private sync to review its current source.');
    let expected=state.version;
    const ensureReady=async()=>{
      await saving;await navigationSaving;
      assertNutritionSession(replacementSession);
      if(generation!==capturedGeneration||state.version!==expected||mode!=='replace-local'&&(savedGeneration!==generation||pendingPhotoBlobs.size||navigationError))throw Error('The local copy changed during review. Close this dialog and read both copies again.');
      await store.assertVersion(expected);
    };
    surface=openPrivateWorkbook<PrivateWorkbookSource|PackedPrivateWorkbookSource>({
      mode,config:state.sync,fixedPath:migrating?state.sync!.path:canonicalWorkbookPath,
      credential:config=>sameGitHubDestination(state.sync,config)?token||undefined:undefined,
      canonical:migrating?{path:canonicalWorkbookPath,inspect:readCanonicalWorkbook}:undefined,
      dialog,ensureReady,inspectRevision:readPrivateWorkbookMetadata,inspect:async(config,credential)=>{
        if(migrating?!(['owner','repo','branch','path'] as const).every(key=>state.sync?.[key]===config[key]):config.path!==canonicalWorkbookPath)throw Error('The saved filename migration source changed. Reopen private sync and read the selected files again.');
        let source:PrivateWorkbookSource|PackedPrivateWorkbookSource;
        try{source=mode==='replace-local'?await readReplacementWorkbook(config,credential):await readPrivateWorkbook(config,credential);}
        catch(reason){if(reason instanceof GitHubAuthenticationError)await rejectPrivateCredential(config,credential);throw reason;}
        if((['owner','repo','branch','path'] as const).some(key=>source.config[key]!==config[key]))throw Error('The saved legacy file was not found at its exact destination. A different filename cannot stand in for that source. Review the saved destination and recovery before continuing.');
        return source;
      },
      initialize:async(source,credential,requested,legacy,progress)=>{
        await ensureReady();
        const action=requested??mode;
        const retainConnection=!!credential&&token===previousToken&&(sameGitHubDestination(previousConfig,source.config)||action==='replace-local'&&!previousConfig);
        const resumeSync=retainConnection&&(action==='replace-local'||!previousSyncPaused);
        try{
        if(action!=='migrate-canonical'){
          await store.preserveComparisonReview(book.id,sessionStorage.getItem(previousReviewKey)??undefined);
          await ensureReady();
        }
        if(migrating&&legacy&&source.config.path===canonicalWorkbookPath){
          if('packedBook'in legacy)throw Error('Filename migration requires the complete legacy source. Nothing was replaced.');
          await store.preservePrivateWorkbook(legacy,expected);await ensureReady();
        }
        if(action==='replace-local'){
          await replaceNutritionWorkbook(replacementSession,()=>store.usePrivateWorkbook(source,expected,{resumeSync,localBook:book,photos:[...pendingPhotoBlobs.values()]}),()=>{
            replacementCommitted=true;
            pendingPhotoBlobs.clear();navigationError=undefined;fullSaveRequired=false;scopedChanges.length=0;
            token=retainConnection?credential:'';rememberPrivateSync=retainConnection&&previousRemember;privateSyncConflict=false;preservedSyncConflict=undefined;
            adoptSavedWorkbook();status=resumeSync?'Using verified GitHub copy — private sync connected; prior local copy in recovery':source.config.path===canonicalWorkbookPath?'Using fnt-data.json in this browser - prior copies in recovery; automatic sync paused':'Using the legacy GitHub copy locally - reopen filename migration to create fnt-data.json; automatic sync paused';
          },{allowUnsaved:true});
        }else if(action==='migrate-canonical'){
          if('packedBook'in source)throw Error('Filename migration requires the complete source. Nothing was replaced.');
          const prepared=await store.prepareCanonicalMigration(source,expected);state=prepared.state;expected=state.version;
          const canUpload=()=>surface?.open===true&&generation===capturedGeneration&&state.version===expected&&token===previousToken&&(['owner','repo','branch','path'] as const).every(key=>state.sync?.[key]===source.config[key]);
          const result=await createCanonicalWorkbook(state,prepared.migration,credential,fetch,await store.originals(),{
            assertCurrent:ensureReady,canUpload,
            beforeUpload:async attempt=>{await ensureReady();if(!canUpload())throw Error('Filename migration context changed. Creation was not started.');await store.rememberSyncAttempt(prepared.migration.target,attempt);},
          });
          try{state=await store.finishCanonicalMigration(prepared.migration,result,expected);}
          catch(reason){throw Error(`Creating fnt-data.json succeeded, but local confirmation failed. Do not retry blindly; read both files and local recovery. ${reason instanceof Error?reason.message:String(reason)}`);}
          token='';rememberPrivateSync=false;privateSyncConflict=false;preservedSyncConflict=undefined;
          status='This device now uses fnt-data.json - legacy file retained; automatic sync paused';
        }else{
          if('packedBook'in source)throw Error('Remote replacement requires the complete source. Nothing was replaced.');
          state=await store.preparePrivateReplacement(source,expected);expected=state.version;
          const prepared=state,config=source.config;
          const canUpload=()=>surface?.open===true&&generation===capturedGeneration&&state.version===expected&&token===previousToken&&(['owner','repo','branch','path'] as const).every(key=>state.sync?.[key]===config[key]);
          const result=await syncGitHub(prepared,credential,fetch,await store.originals(),{
            replaceRemote:{sha:source.sha,progress,preserve:actual=>store.preservePrivateWorkbook(actual,prepared.version).then(()=>{})},
            canUpload,
            beforeUpload:async attempt=>{await ensureReady();if(!canUpload())throw Error('Replacement context changed. GitHub was not replaced by this request.');await store.rememberSyncAttempt(config,attempt);},
          });
          try{
            const metadata=await store.syncMetadata(prepared.version,{sha:result.sha,acknowledged:result.acknowledged,confirmed:result.confirmed,originals:result.originals,paused:!resumeSync,review:false,wholeCopyResolved:true});
            state={...state,...metadata};
          }catch(reason){
            throw Error(`GitHub replacement succeeded, but local confirmation failed. Do not retry blindly; inspect GitHub and local recovery. ${reason instanceof Error?reason.message:String(reason)}`);
          }
          token=retainConnection?credential:'';rememberPrivateSync=retainConnection&&previousRemember;privateSyncConflict=false;preservedSyncConflict=undefined;
          status=resumeSync?'GitHub replaced with this browser copy — private sync connected; displaced copy in recovery':'GitHub replaced with this browser copy - displaced GitHub copy in recovery; automatic sync paused';
        }
        if(action!=='migrate-canonical')sessionStorage.removeItem(previousReviewKey);
        if(retainConnection&&previousRemember&&credential!==previousToken)await store.rememberSyncToken(source.config,credential);
        privateSyncFailures=0;privateSyncRetryAt=0;
        if(error===privateSyncError)error='';
        privateSyncError=undefined;
        channel?.postMessage({version:state.version});
        }catch(reason){
          if(replacementCommitted)throw pausePublication(reason);
          if(reason instanceof GitHubAuthenticationError&&previousConfig)await rejectPrivateCredential(previousConfig,credential);
          throw reason;
        }
      },
      opened:()=>{
        try{render();}
        catch(reason){if(!replacementCommitted)throw reason;flash(pausePublication(reason));}
      },
    });
    surface.addEventListener('close',release,{once:true});
  }catch(reason){
    status='Copy replacement could not start - local data retained';flash(reason);release();
  }
}
async function openSync(options?:{readOnly:boolean;complete:(connected:boolean)=>void}):Promise<void> {
  const savedConfig=state.sync?clone(state.sync):undefined;
  const tokenAtOpen=token;
  let remembered=rememberPrivateSync;
  let credentialError:string|undefined;
  try{
    const savedToken=savedConfig&&await store.syncToken(savedConfig);
    remembered=!!savedToken;
    if(savedToken&&!tokenAtOpen&&token===tokenAtOpen&&sameGitHubDestination(state.sync,savedConfig)){
      token=savedToken;nutritionTemplateConnection.replace();
    }
  }
  catch(reason){credentialError=reason instanceof Error?reason.message:String(reason);}
  if(JSON.stringify(savedConfig)!==JSON.stringify(state.sync)){flash('The sync destination changed. Reopen private sync to review the saved connection.');options?.complete(false);return;}
  if(credentialError===undefined&&privateCredentialReadError){
    if(error===privateCredentialReadError)error='';
    privateCredentialReadError='';renderSaveStatus();
  }
  rememberPrivateSync=remembered;
  const cfg=state.sync?clone(state.sync):githubFormDefaults();
  dialog('Optional private GitHub sync',`<form id="sync-form"><label>Personal repository owner<input id="sync-owner" value="${esc(cfg?.owner)}" required autocomplete="off"></label><label>Private data repository<input id="sync-repo" value="${esc(cfg?.repo)}" required></label><label>Existing branch<input id="sync-branch" value="${esc(cfg?.branch??'main')}" required></label><label>JSON path<input id="sync-path" value="${esc(cfg.path)}" required></label><label>Fine-grained token: Contents read/write, only this data repository<input id="sync-token" type="password" autocomplete="off" required></label><label class="inline"><input id="sync-remember" type="checkbox" ${rememberPrivateSync?'checked':''}>Remember on this trusted device</label><button class="primary">Connect & sync now</button><button id="disconnect" type="button">Disconnect</button></form>`,d=>{
    let connected=false,connecting=false;
    const destination=()=>({
      owner:d.querySelector<HTMLInputElement>('#sync-owner')!.value.trim(),repo:d.querySelector<HTMLInputElement>('#sync-repo')!.value.trim(),
      branch:d.querySelector<HTMLInputElement>('#sync-branch')!.value.trim(),path:d.querySelector<HTMLInputElement>('#sync-path')!.value.trim(),
    });
    const tokenInput=d.querySelector<HTMLInputElement>('#sync-token')!;
    const updateCredentialRequirement=()=>{
      const reusable=!!token&&sameGitHubDestination(state.sync,destination());
      tokenInput.required=!reusable;
      tokenInput.placeholder=reusable?'Leave blank to use this connection':'Enter a token for this destination';
    };
    d.querySelector('form')!.addEventListener('input',updateCredentialRequirement);
    updateCredentialRequirement();
    if(credentialError!==undefined){
      const warning=document.createElement('p');warning.setAttribute('role','alert');
      warning.textContent=`The saved sign-in could not be read: ${credentialError} This is not a rejection from GitHub. The current sign-in and trusted-device choice are retained. Retry after local storage is available, or deliberately disconnect to forget the saved connection.`;
      d.querySelector('form')!.prepend(warning);
    }
    const actions=document.createElement('div');actions.className='button-row';
    const connect=d.querySelector<HTMLButtonElement>('.primary')!;
    d.querySelector<HTMLInputElement>('#sync-path')!.readOnly=true;
    connect.disabled=legacyPrivateSync()&&!options?.readOnly;
    connect.before(actions);actions.append(connect,d.querySelector<HTMLButtonElement>('#disconnect')!);
    const readStatus=document.createElement('p');readStatus.setAttribute('role','status');
    if(options?.readOnly){
      const explanation=document.createElement('p');
      explanation.textContent='Connect to read comparison copies. This does not upload, replace the workbook, or resume automatic sync.';
      d.querySelector('form')!.before(explanation);
      d.querySelector<HTMLButtonElement>('.primary')!.textContent='Connect & read copies';
      d.querySelector('form')!.append(readStatus);
      d.addEventListener('close',()=>options.complete(connected));
    }
    if(!options?.readOnly){
      if(legacyPrivateSync()){
        const migrate=document.createElement('button');migrate.type='button';migrate.textContent='Use fnt-data.json on this device';
        migrate.onclick=()=>{d.close();void openWorkbookCopy('migrate-canonical');};actions.append(migrate);
        const explanation=document.createElement('p');explanation.className='muted';explanation.textContent='This saved legacy destination is unchanged. Automatic sync is stopped until you explicitly move this device to fnt-data.json. Read both files with the migration control; reconnecting here cannot silently switch files.';actions.before(explanation);
      }
    }
    d.querySelector('form')!.onsubmit=async e=>{
      e.preventDefault();if(connecting)return;await flush();if(savedGeneration!==generation)return;
      const read=(id:string)=>d.querySelector<HTMLInputElement>(id)!.value.trim();
      const next={owner:read('#sync-owner'),repo:read('#sync-repo'),branch:read('#sync-branch'),path:read('#sync-path')};
      let attemptedCredential='';
      try{
        const sameSaved=state.sync&&(['owner','repo','branch','path'] as const).every(key=>state.sync?.[key]===next[key]);
        if(next.path!==canonicalWorkbookPath&&!(options?.readOnly&&sameSaved))throw Error('Workbook sync now uses fnt-data.json. Complete the filename migration before reconnecting this device.');
        if(legacyPrivateSync()&&!options?.readOnly)throw Error('Read both files with Use fnt-data.json on this device before changing the saved destination.');
        const remember=d.querySelector<HTMLInputElement>('#sync-remember')!.checked,nextToken=read('#sync-token')||(sameSaved?token:'');
        if(!nextToken)throw Error('Enter a token for the selected private sync destination.');
        attemptedCredential=nextToken;tokenInput.value='';
        if(options?.readOnly){
          connecting=true;d.querySelector<HTMLButtonElement>('.primary')!.disabled=true;readStatus.textContent='Verifying private GitHub access...';
          await listComparisonSnapshots(next,nextToken,book.id);
          if(!d.open)return;
        }
        if(!options?.readOnly||!sameSaved)state=await store.metadata(state.version,s=>({...s,sync:next,remoteSha:JSON.stringify(next)===JSON.stringify(s.sync)?s.remoteSha:undefined,...(options?.readOnly?{syncPaused:true}:{})}));
        await store.rememberSyncToken(remember?next:undefined,remember?nextToken:undefined);
        token=nextToken;nutritionTemplateConnection.replace();rememberPrivateSync=remember;privateSyncFailures=0;privateSyncRetryAt=0;
        if(options?.readOnly){connected=true;d.close();renderStatus();return;}
        privateSyncConflict=false;privateReplacementUnconfirmed=false;d.close();await manualSave();
      }catch(e){
        let failure=e;
        if(e instanceof GitHubAuthenticationError)try{await rejectPrivateCredential(next,attemptedCredential);}catch(reason){failure=reason;}
        if(options?.readOnly)readStatus.textContent=failure instanceof Error?failure.message:String(failure);else flash(failure);
      }
      finally{connecting=false;updateCredentialRequirement();d.querySelector<HTMLButtonElement>('.primary')!.disabled=legacyPrivateSync()&&!options?.readOnly;}
    };
    d.querySelector<HTMLButtonElement>('#disconnect')!.onclick=async()=>{
      try{await flush();await store.rememberSyncToken();state=await store.metadata(state.version,s=>({...s,sync:undefined,remoteSha:undefined}));token='';nutritionTemplateConnection.replace();rememberPrivateSync=false;clearTimeout(privateSyncTimer);status='Disconnected - local only';renderStatus();d.close();}catch(e){flash(e);}
    };
  });
}
function openSafety():void {
  dialog('Your data, deliberately local',`<p><b>Local autosave:</b> edits and their pending-operation IDs are committed together in IndexedDB. "Saved" appears only after the transaction completes. Save also creates a local checkpoint, or syncs if connected.</p><p><b>Independent backups matter:</b> browser data can be evicted, cleared, or lost with your device. Download full backups regularly. Recovery history on the same device is not a separate backup.</p><p><b>Nothing uploaded by default:</b> no analytics, hosted spreadsheet engine, account requirement, or bundled personal workbook. Optional GitHub sync verifies the repository is private before uploading. Conflicts preserve both versions instead of last-write-wins.</p><p><b>Review build:</b> not yet a certified replacement for Excel. Unsupported calculations display errors, not stale cached results. The original workbook remains authoritative. Text-based INDIRECT cannot follow source renames by definition.</p><p id="storage-info"></p>`,d=>{
    void navigator.storage?.estimate().then(e=>{const p=d.querySelector('#storage-info');if(p)p.textContent=`Browser storage: approximately ${((e.usage??0)/1048576).toFixed(1)} MB used of ${((e.quota??0)/1048576).toFixed(0)} MB available.`;});
  });
}
function deleteSelection(structural:boolean):void {
  if(!editableReference()){flash('Edit the live list source instead.');return;}
  const s=sheet(),b=bounds(),kind=structural?selectionMode():'cells',rowIndices=selectedAxisIndices('row'),columnIndices=selectedAxisIndices('column');
  if(structural&&kind!=='cells'&&!sheetAxisSelectionAllowed('Deleting rows or columns'))return;
  const owner=scopedSelectionTable();
  if(owner&&!referenceId&&kind!=='cells'){const axis=kind==='rows'?'row':'column';runTableEdit(owner.id,axis,{kind:'delete',ids:(axis==='row'?rowIndices:columnIndices).map(i=>(axis==='row'?s.rows:s.columns)[i].id)},`Delete table ${kind}`);return;}
  if(referenceId&&kind==='rows'){
    try{
      const ids=selectedReferenceRows(),source=activeReference()!,usages=ids.map(id=>referenceUsages(book,source,id));
      if(usages.some(u=>u.linked||u.formulas||u.manual)){
        const choices=referenceChoices(book,source).filter(c=>!ids.includes(c.row));
        dialog('Options are in use',`<p>${usages.reduce((n,u)=>n+u.linked,0)} linked cells. Formula or manual lookups may also use these options. Hide options to preserve history, replace exact links, or cancel.</p><button id="archive-option">Hide selected options</button>${ids.length===1?`<label>Replace linked values with<select id="replacement"><option value="">Choose replacement</option>${choices.map(c=>`<option value="${c.row}">${esc(c.value)}</option>`).join('')}</select></label><button id="delete-option">Replace links and delete</button>`:''}`,d=>{
          d.querySelector<HTMLButtonElement>('#archive-option')!.onclick=()=>{mutate('Archive options',()=>{source.archivedRows=[...new Set([...source.archivedRows,...ids])];});d.close();};
          d.querySelector<HTMLButtonElement>('#delete-option')?.addEventListener('click',()=>{if(mutate('Replace and delete option',()=>removeReferenceValue(book,activeReference()!,ids[0],d.querySelector<HTMLSelectElement>('#replacement')!.value||undefined,!!owner)))d.close();});
        });return;
      }
      if(owner)runTableEdit(owner.id,'row',{kind:'delete',ids},'Delete table options');
      else mutate('Delete options',()=>ids.forEach(id=>removeReferenceValue(book,activeReference()!,id)));return;
    }catch(e){flash(e);return;}
  }
  if(referenceId&&kind==='columns'){
    const ids=columnIndices.map(i=>s.columns[i]).filter(c=>gridReference()!.columns.includes(c.id)).map(c=>c.id);
    if(owner)runTableEdit(owner.id,'column',{kind:'delete',ids},'Delete reference fields');
    else mutate('Delete reference fields',()=>deleteReferenceColumns(book,activeReference()!,ids));extraSelections=[];return;
  }
  mutate(kind==='rows'?'Delete rows':kind==='columns'?'Delete columns':'Clear cells',()=>{
    if(kind==='rows'){
      if(rowIndices.length===s.rows.length)throw Error('Keep at least one row.');
      deleteRows(book,s,rowIndices.map(i=>s.rows[i].id));extraSelections=[];
      selected={r:Math.min(b.r1,s.rows.length-1),c:s.columns.length-1};anchor={r:selected.r,c:0};
    }else if(kind==='columns'){
      if(columnIndices.length===s.columns.length)throw Error('Keep at least one column.');
      for(const c of columnIndices.map(i=>s.columns[i]))deleteColumn(book,s,c.id);extraSelections=[];
      selected={r:s.rows.length-1,c:Math.min(b.c1,s.columns.length-1)};anchor={r:0,c:selected.c};
      renderedTarget=`${sheetId}:${selected.r}`;
    }else eachSelected((s,r,c)=>{
      if(allTables(book).some(t=>t.sheet===s.id&&t.header===s.rows[r].id&&t.columns.some(x=>x.column===s.columns[c].id)))throw Error('Rename table headers explicitly.');
      setInput(book,s,s.rows[r].id,s.columns[c].id,'');
    });
  });
}
document.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229||e.altKey||!(e.ctrlKey||e.metaKey)||!['f','s'].includes(e.key.toLowerCase()))return;
  e.preventDefault();e.stopPropagation();
  if(e.key.toLowerCase()==='s'){
    if(book&&!comparisonActive&&!document.querySelector('dialog[open]:not(.color-picker)'))void manualSave();
    return;
  }
  const existing=document.querySelector<HTMLInputElement>('.find-dialog[open] #find-text');
  if(existing){document.querySelector<HTMLButtonElement>('.find-dialog[open] #text-tab')!.click();existing.focus();existing.select();return;}
  if(!book)return;
  if(document.querySelector('dialog[open]')){flash('Close the current dialog before opening Find and Replace.');return;}
  void action('find');
},{capture:true});
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.keyCode===229)return;
  if(resizing){if(e.key==='Escape'){e.preventDefault();finishResize(false);}return;}
  if(!book||comparisonActive||document.querySelector('dialog[open]:not(.color-picker)'))return;
  if(busy)return;
  const target=e.target as HTMLElement,editing=['INPUT','TEXTAREA','SELECT'].includes(target.tagName)||target.isContentEditable;
  if(target.closest('button,summary,.sheet-tab,.tab-context-menu'))return;
  if(editing)return;
  if(hasNativeTextSelection())return;
  if(e.altKey&&e.key==='ArrowDown'){e.preventDefault();openCellDropdown();return;}
  const mod=e.ctrlKey||e.metaKey;
  if(mod&&!e.altKey&&!e.shiftKey&&!e.getModifierState('AltGraph')&&e.key.toLowerCase()==='t'){e.preventDefault();openCreateTable();return;}
  if(mod&&!e.altKey&&!e.getModifierState('AltGraph')&&e.key.toLowerCase()==='h'){e.preventDefault();void action(e.shiftKey?'clear-hypothetical':'hypothetical');return;}
  if(mod&&!e.getModifierState('AltGraph')&&e.key.toLowerCase()==='g'){e.preventDefault();groupSelected(e.shiftKey,undefined,e.altKey?'range':'summary');return;}
  if(mod&&!e.shiftKey&&!e.getModifierState('AltGraph')){
    const shortcut=formattingShortcuts.find(shortcut=>shortcut.key===e.key.toLowerCase()&&shortcut.alt===e.altKey);
    if(shortcut){e.preventDefault();void action(shortcut.action);return;}
  }
  if(mod&&e.key.toLowerCase()==='c')return;
  if(mod&&['z','y','a'].includes(e.key.toLowerCase())){
    e.preventDefault();void action(e.key.toLowerCase()==='z'?(e.shiftKey?'redo':'undo'):e.key.toLowerCase()==='y'?'redo':'select-all');return;
  }
  if(e.key==='Escape'){copied=undefined;movingRows=movingColumns=undefined;clearMovePreview();render();return;}
  if(e.key==='Enter'||e.key==='F2'){e.preventDefault();syncDraft(inputText(current()),true);return;}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.key)){
    if(!mod||!e.shiftKey)extraSelections=[];
    e.preventDefault();navigateSelection(e.key,e.shiftKey);return;
  }
  if((e.key==='Delete'||e.key==='Backspace')&&!mod&&!e.altKey){e.preventDefault();deleteSelection(e.key==='Delete');}
  else if(e.key.length===1&&!mod&&!e.altKey){
    const s=sheet(),row=s.rows[selected.r].id,column=s.columns[selected.c].id,cell=current(),validation=cellValidation(s,row,column);
    const custom=!!validation&&((book.pickerSources[`default:${s.id}:${column}`]??book.pickerSources[`${s.id}:${column}`])==='manual'||!cell.binding&&!cell.formula&&cell.value!==undefined&&cell.value!==null&&cell.value!=='');
    e.preventDefault();
    if(validation&&!custom)openCellDropdown(undefined,true,e.key);
    else{
      const edit=ensureCellTextEdit(),value=inputText(current()),beforeMode=draftLiteral;
      syncDraft(e.key,true,custom);
      const input=root.querySelector<HTMLTextAreaElement>('.cell-inline-editor')??root.querySelector<HTMLTextAreaElement>('#formula');
      if(draft===e.key&&input){
        const changes=edit.groups.record({value,start:0,end:value.length,direction:'none'},textInputState(input),'insertText',performance.now());
        recordCellTextModes(edit,changes,beforeMode,draftLiteral);edit.editor=input;renderSaveStatus();
      }
    }
  }
});
enableButtonTextSelection();
document.addEventListener('paste',e=>{
  const own=e.clipboardData?.getData('application/x-fnt-copy')===clipboardId&&!!copied;
  if(e.defaultPrevented||!book||comparisonActive||nativeTextClipboardTarget(e.target)&&!(own&&emptyDropdownSearch(e.target))||document.querySelector('dialog[open]'))return;
  const text=e.clipboardData?.getData('text/plain');if(!text)return;e.preventDefault();
  if(own){closeCellDropdown?.();pasteCells();return;}
  pasteText(text);
});
function pasteText(text:string):void{
  if(!clipboardRectangle('Paste'))return;
  if(!editableReference()){flash('Edit the live list source instead.');return;}
  let parsed:string[][]|undefined,cellSheets:ReadonlySet<string>|undefined;
  const s=sheet();
  try{
    parsed=calendarPlan?parseTsv(text):undefined;
    if(!busy&&!referenceId&&selectionMode()==='cells'&&!s.mealLog&&!isMasterSheet(book,s)){
      const rows=parsed??=parseTsv(text),positionAt=pastePositions(),updates:{row:string;column:string;value:string}[]=[];
      let complete=true;
      rows.forEach((row,i)=>row.forEach((value,j)=>{
        const p=positionAt(i,j);
        if(p)updates.push({row:s.rows[p.r].id,column:s.columns[p.c].id,value});else complete=false;
      }));
      if(complete)cellSheets=textPasteCellSheets(book,s,updates);
    }
  }catch(error){flash(error);return;}
  mutate('Paste text',()=>{
    const rows=parsed??parseTsv(text),s=sheet();let positionAt=pastePositions();
    if(!referenceId&&isMasterSheet(book,s)){
      const selectedRow=s.rows[selected.r]?.id;
      const updates=rows.flatMap((values,i)=>values.map((value,j)=>{
        const position=positionAt(i,j);if(!position)throw Error('Paste exceeds this sheet.');
        return{row:s.rows[position.r].id,column:s.columns[position.c].id,value};
      }));
      if(selectionMode()!=='columns'&&updates.some(update=>allTables(book).some(table=>table.sheet===s.id&&table.header===update.row&&table.columns.some(field=>field.column===update.column))))throw Error('Rename table headers explicitly.');
      inheritPastedTableGroups(book,s,updates,selectionMode()==='rows'?'row':selectionMode()==='columns'?'column':undefined);
      const write=()=>{for(const update of updates){
        const expanded=update.value!==''?expandPastedTableColumn(book,s,update.row,update.column):undefined,owner=tableAt(book,s.id,update.row,update.column);
        if(owner?.header===update.row){
          if(selectionMode()!=='columns'&&!expanded)throw Error('Rename table headers explicitly.');
          if(!update.value.trim()||update.value.startsWith('='))throw Error('Pasted table headers require plain text names.');
          const field=owner.columns.find(field=>field.column===update.column)!;
          update.value=uniqueName(owner.columns.filter(other=>other!==field).map(other=>other.name),update.value.trim());
        }
        writeGridCell(book,s,update.row,update.column,update.value);
      }
        if(selectionMode()==='rows')inheritPastedMasterFoodDates(book,s,[...new Set(updates.map(update=>update.row))]);
      };
      if(updates.some(update=>isMasterDayInput(book,s,update.row,update.column)))editMasterDayInputs(book,s,updates,write);else write();
      if(selectedRow)selected.r=s.rows.findIndex(row=>row.id===selectedRow);
      anchor={...selected};scrollTarget=calendarPlan?{row:selected.r,contextRows:0,align:'nearest'}:selected.r;
      return;
    }
    const targets=rows.flatMap((row,i)=>row.map((_,j)=>{const p=positionAt(i,j);if(!p)throw Error('Paste exceeds this sheet or list.');return{row:s.rows[p.r].id,column:s.columns[p.c].id};}));
    inheritPastedTableGroups(book,s,targets,selectionMode()==='rows'?'row':selectionMode()==='columns'?'column':undefined);
    rows.forEach((row,i)=>row.forEach((value,j)=>{
      const p=positionAt(i,j);if(!p)throw Error('Paste exceeds this sheet or list.');
      const expanded=value!==''?expandPastedTableColumn(book,s,s.rows[p.r].id,s.columns[p.c].id):undefined,owner=tableAt(book,s.id,s.rows[p.r].id,s.columns[p.c].id);
      if(owner?.header===s.rows[p.r].id){
        if(selectionMode()!=='columns'&&!expanded)throw Error('Rename table headers explicitly.');
        if(!value.trim()||value.startsWith('='))throw Error('Pasted table headers require plain text names.');
        const field=owner.columns.find(field=>field.column===s.columns[p.c].id)!;
        value=uniqueName(owner.columns.filter(other=>other!==field).map(other=>other.name),value.trim());
      }
      const count=s.rows.length;writeGridCell(book,s,s.rows[p.r].id,s.columns[p.c].id,value);if(count!==s.rows.length&&!calendarPlan)positionAt=pastePositions();
    }));
  },false,undefined,undefined,cellSheets);
}
document.addEventListener('cut',e=>{
  if(e.defaultPrevented||!book||comparisonActive||hasNativeTextSelection()||nativeTextClipboardTarget(e.target)||document.querySelector('dialog[open]'))return;
  if(!commitDraft())return;e.preventDefault();if(!copyCells(true))return;
  e.clipboardData?.setData('application/x-fnt-copy',clipboardId);
  e.clipboardData?.setData('text/plain',copiedText(copied!));
});
document.addEventListener('copy',e=>{
  if(e.defaultPrevented||!book||hasNativeTextSelection()||nativeTextClipboardTarget(e.target)&&!emptyDropdownSearch(e.target))return;
  e.preventDefault();if(!copyCells())return;e.clipboardData?.setData('text/plain',copiedText(copied!));
  e.clipboardData?.setData('application/x-fnt-copy',clipboardId);e.preventDefault();
});
function emptyDropdownSearch(target:EventTarget|null):boolean{
  return target instanceof HTMLInputElement&&!!target.closest('.cell-dropdown')&&target.value===''&&target.selectionStart===target.selectionEnd;
}
document.addEventListener('click',e=>{if(appendDraft&&!(e.target as HTMLElement).closest('.reference-append-row')&&!commitDraft()){e.preventDefault();e.stopImmediatePropagation();}});
window.addEventListener('beforeunload',e=>{if(store?.connectionError||store?.recoveryPending||store?.recoveryError||memoryRecoveryFailure||incomingPublicationFailed||pausedDraftLogging||generation!==savedGeneration||pendingPhotoBlobs.size||draft!==undefined||appendDraft||colorPicker?.pending||navigationError||cookingPanel?.hasDraft()){e.preventDefault();e.returnValue='Workbook edits or recovery copies still require preservation';}});
window.addEventListener('resize',()=>drawRowWindow?.());
window.addEventListener('online',()=>{if(state?.sync){privateSyncRetryAt=0;status=token?'Online — private sync pending':'Online — saved locally; sign in to resume private sync';renderStatus();schedulePrivateSync(0);}});
window.addEventListener('offline',()=>{clearTimeout(privateSyncTimer);status='Offline - local autosave remains available';renderStatus();});
function resumeLocalStorage():void{void recheckLocalStorage();}
document.addEventListener('input',()=>{if((draft!==undefined||appendDraft)&&(store?.connectionError||memoryRecoveryActive))scheduleMemoryRecovery();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resumeLocalStorage();});
window.addEventListener('focus',resumeLocalStorage);
window.addEventListener('pageshow',resumeLocalStorage);
channel?.addEventListener('message',e=>{if(state&&e.data.version>state.version){error='Another tab saved newer changes. Download a backup of this tab before reloading; further saves are blocked by revision checks.';renderStatus();}});
async function start():Promise<void> {
  const stopLoading=mountStartupLoading(root);
  const publishedStarter=!existingDataOnly&&(import.meta.env.PROD||import.meta.env.VITE_FNT_SYNTHETIC_STARTER!=='true');
  let stage='opening local storage';
  try{
    store=await Store.open(undefined,()=>{
      stopLoading();
      root.innerHTML='<main class="startup"><h1>Waiting for another Fnt tab</h1><p role="status">Keep this page open. First save any edits in other Fnt tabs or installed app windows in this browser profile, then close those other tabs or windows so local storage can finish upgrading.</p><p>This page will continue automatically. Your existing workbook has not been replaced. Do not clear browser or site data.</p></main>';
    },()=>new Promise<boolean>(resolve=>{
      const d=dialog('Safely enable independent recovery','<p>First save or download a backup of edits in every other Fnt tab and installed app window in this browser profile, then close those copies. Updating local storage can prevent an older page from saving its remaining memory edits.</p><p>No update has started. Continue only after the other copies are safely saved and closed. Choosing Not now keeps the current local storage; independent recovery stays unavailable.</p><div class="button-row"><button type="button" class="primary" data-storage-upgrade>Other copies are saved and closed — enable recovery</button><button type="button" data-storage-defer>Not now</button></div>');
      let accepted=false;
      d.querySelector<HTMLButtonElement>('[data-storage-upgrade]')!.onclick=()=>{accepted=true;d.close();};
      d.querySelector<HTMLButtonElement>('[data-storage-defer]')!.onclick=()=>d.close();
      d.addEventListener('close',()=>resolve(accepted),{once:true});
    }));store.onConnectionChange=localStorageConnectionChanged;store.onRecoveryChange=()=>renderSaveStatus();stage='loading the saved workbook';const loaded=await store.load();
    if(loaded){
      state=loaded;book=clone(state.book);
      if(!existingDataOnly&&(!book.catalogMigrations?.includes(dropdownCatalog.id)||!book.catalogMigrations.includes(dropdownFormatMigration)||!book.catalogMigrations.includes(dropdownGroupMigration))){
        const before=await store.backup(state),result=seedDropdownCatalog(book,book.catalogMigrations?.includes(dropdownCatalog.id)?new Set():await verifiedCatalogOrigins(before));
        if(result.changed){
          state=await store.save(result.book,state.version,'Add original Dropdowns catalogs',true,undefined,{recoveryArchive:stringifyArchive(before)});
          book=clone(state.book);
          // Undo also records the user's choice not to seed these catalogs again.
          undo.push({book:{...clone(before.state.book),catalogMigrations:book.catalogMigrations}});
          channel?.postMessage({version:state.version});
        }
      }
      if(publishedStarter&&untouchedStarter(state,await store.originalCount())){
        try{
          const publishedId=await publishedTestingId();
          if(state.publishedSnapshot!==publishedId){
            const snapshot=await loadPublishedTesting(fetch,publishedId);
            const before=await store.backup(state);
            state=await store.save(snapshot.book,state.version,'Load published testing workbook',true,undefined,{localOnly:true,recoveryArchive:stringifyArchive(before),publishedSnapshot:snapshot.id,originals:snapshot.originals,photos:snapshot.photos});
            book=clone(state.book);
            if(snapshot.missingPhotos?.length)error=`${snapshot.missingPhotos.length} published photo originals are unavailable. Their references were retained; no image bytes were invented or recovered from another device.`;
          }
        }catch(e){error=`Published testing data could not be updated; your existing workbook was retained. ${String(e)}`;}
      }
    }else{
      stage='checking independent recovery copies';
      const copies=await store.independentRecoveryCopies();
      if(copies.length){
        root.innerHTML='<main class="startup"><h1>Your previous workbook needs recovery</h1><p role="status">Independent local copies are available. No starter workbook or GitHub copy has been loaded. Choose a saved or retained-memory copy to inspect or recover. The original copies remain preserved.</p><button type="button" class="primary" data-independent-recovery>Review independent recovery copies</button></main>';
        root.querySelector<HTMLButtonElement>('[data-independent-recovery]')!.onclick=()=>void openIndependentRecovery(true);
        await openIndependentRecovery(true,copies);return;
      }
      if(existingDataOnly){
        root.innerHTML='<main class="startup"><h1>No saved workbook at this address</h1><p role="alert">This local preview opens existing data only. No demo, published workbook or private copy has been loaded, and private sync has not been connected.</p><p>Workbook data belongs to its original address and browser profile. Open the address and profile where you saved it; do not clear site data.</p><button type="button" class="primary" data-open-private-workbook>Open existing private workbook</button></main>';
        root.querySelector<HTMLButtonElement>('[data-open-private-workbook]')!.onclick=()=>openPrivateWorkbook<PrivateWorkbookSource>({
          dialog,fixedPath:canonicalWorkbookPath,
          ensureReady:async()=>{if(await store.load())throw Error('A workbook is already saved at this address. Nothing was replaced. Open its existing data or use recovery.');},
          inspect:async(config,credential)=>{
            if(config.path!==canonicalWorkbookPath)throw Error('Private workbook sync uses fnt-data.json.');
            return readPrivateWorkbook(config,credential);
          },
          initialize:async source=>{await store.initializePrivateWorkbook(source);},
          opened:()=>{store.close();void start();},
        });
        return;
      }
      if(publishedStarter){
        stage='loading the published testing workbook';const snapshot=await loadPublishedTesting();book=snapshot.book;
        state=await store.save(book,0,'Load published testing workbook',false,undefined,{localOnly:true,publishedSnapshot:snapshot.id,originals:snapshot.originals,photos:snapshot.photos});
        if(snapshot.missingPhotos?.length)error=`${snapshot.missingPhotos.length} published photo originals are unavailable. Their references were retained; no image bytes were invented or recovered from another device.`;
      }else{book=seedDropdownCatalog(createDemo()).book;state=await store.save(book,0,'Create starter workbook with original Dropdowns catalogs');}
    }
    stage='moving supporting data into DD storage';
    const migrated=existingDataOnly?{changed:false,book}:migrateDropdownData(book);
    if(migrated.changed){
      const before=await store.backup(state);
      state=await store.save(migrated.book,state.version,'Move dropdown records into DD storage',true,undefined,{recoveryArchive:stringifyArchive(before)});
      book=clone(state.book);for(const entry of undo)if('book'in entry)entry.book=migrateDropdownData(entry.book).book;
      channel?.postMessage({version:state.version});
    }
    if(state.sync&&!existingDataOnly){
      try{token=await store.syncToken(state.sync)??'';rememberPrivateSync=!!token;}
      catch(e){privateCredentialReadError=String(e);error=privateCredentialReadError;}
    }
    const savedUndo=await store.undoHistory(state.version,book.id);
    installUndoHistory(savedUndo);
    let remembered:string|null=null;try{remembered=sessionStorage.getItem('fnt-current-sheet');}catch(e){error=`Selected-tab preference unavailable: ${String(e)}`;}
    stage='rendering the spreadsheet';engine=new Engine(book);sheetId=book.sheets.some(s=>s.id===remembered)?remembered!:book.sheets[0].id;const view=restoreView(remembered);if(referenceId&&!workbookView){const s=book.sheets.find(s=>!s.supporting)??book.sheets[0];workbookView={sheet:s.id,selected:{r:0,c:0},anchor:{r:0,c:0},kind:'cells',scroll:0,left:0};}status=existingDataOnly?'Saved locally - existing-data-only preview; private sync is not connected':state.sync?`Saved locally - ${pendingContentCount(state)} pending changes`:'Saved in this browser — local only (not synced)';
    const defaults=existingDataOnly?[]:book.sheets.filter(s=>!s.pagination&&paginationDefault(book,s));
    if(defaults.length){for(const s of defaults)s.pagination=paginationDefault(book,s);changed('Initialize Master date pages',false,false,capturePatch(book,defaults.map(s=>['sheets',book.sheets.indexOf(s),'pagination'])));}
    renderRestoredView(view);
    await navigationSaving;
    openingExistingData=false;
    try{if(!existingDataOnly&&sessionStorage.getItem(`fnt-comparison:${book.id}`))openComparison();}catch(error){flash(`Could not restore the open comparison: ${String(error)}`);}
    if('serviceWorker'in navigator&&import.meta.env.PROD){
      navigator.serviceWorker.addEventListener('message',e=>{
        if(e.data?.type!=='fnt-update-ready'||!Array.isArray(e.data.files))return;
        const current=document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src;
        if(current&&e.data.files.some((file:string)=>new URL(file,location.href).href===current))return;
        if(document.querySelector('#app-update'))return;
        const banner=document.createElement('div');banner.id='app-update';banner.className='app-update';banner.textContent='A newer website version is ready. ';
        const update=document.createElement('button');update.textContent='Save and update';
        update.onclick=()=>void(async()=>{
          const paused=()=>{
            if(!incomingPublicationFailed&&!pausedDraftLogging)return false;
            if(pausedDraftLogging)showDraftLoggingRecovery();
            else flash('Publication recovery is paused. Preserve the saved and current copies before updating.');
            return true;
          };
          if(paused())return;
          if(websiteUpdateRequested)return;
          if(busy){flash('Another local operation is running. Finish or close that operation, then choose Save and update.');return;}
          if(!commitDraft()||mealPanel?.commit()===false)return;
          if(document.querySelector('dialog[open],.cell-dropdown')){flash('Close the open dialog or dropdown, then choose Save and update. Your edits are retained.');return;}
          websiteUpdateRequested=true;clearTimeout(privateSyncTimer);
          update.disabled=true;
          const wasInert=root.inert;
          root.inert=true;
          try{
            update.textContent=privateSyncFlight?'Waiting for current sync…':'Saving locally…';
            const flight=privateSyncFlight;
            if(flight){
              let timer:ReturnType<typeof setTimeout>|undefined;
              try{
                await Promise.race([flight,new Promise<never>((_,reject)=>{
                  timer=setTimeout(()=>reject(Error('The current sync has not finished. Your edits remain here; no update was started. Wait for the sync status or timeout, then retry Save and update.')),120000);
                })]);
              }finally{clearTimeout(timer);}
            }
            update.textContent='Saving locally…';
            await navigationSaving;await flush();
            if(paused())return;
            if(busy||privateSyncFlight||savedGeneration!==generation||pendingPhotoBlobs.size||navigationError){flash('Local saving did not complete. Your edits are retained; no update was started. Check the save error or download a backup.');return;}
            location.reload();
          }finally{
            websiteUpdateRequested=false;root.inert=incomingPublicationFailed||pausedDraftLogging!==undefined||wasInert;
            update.disabled=false;update.textContent='Save and update';
            schedulePrivateSync();
          }
        })().catch(flash);
        banner.append(update);root.before(banner);
      });
      const cacheFailed=(e:unknown)=>{flash(`Offline app cache failed: ${String(e)}`);};
      void registerOfflineCache(navigator.serviceWorker,cacheFailed).then(()=>{
        const current=document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src;
        const acknowledge=()=>navigator.serviceWorker.controller?.postMessage({type:'fnt-shell-loaded',file:current});
        navigator.serviceWorker.addEventListener('controllerchange',acknowledge);acknowledge();
      }).catch(cacheFailed);
    }
    if(token&&navigator.onLine)await manualSave(true);
    restoreSavedCommittedTextEditor();
  }catch(e){root.innerHTML=`<main class="startup"><h1>Could not finish ${esc(stage)}</h1><p>${esc(String(e))}</p><p>Your browser data has not been cleared. Do not delete site data. ${stage==='rendering the spreadsheet'?'Reload after the application error is fixed.':'Check browser storage access, or restore a complete independent backup.'}</p></main>`;}
  finally{stopLoading();}
}
void start();
import {displayFraction,parseFraction,quantityInputText} from './quantity';
import {buildDatePages,datePagesIcon,onePageIcon,pageForDate,paginationDefault,validatePagination,type DatePages,type DatePagination} from './date-pagination';

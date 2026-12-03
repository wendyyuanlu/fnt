import type {Workbook} from './model';
import type {FeatureTarget} from './comparison-features';
export interface FeatureSnapshotHost{
  book:Workbook;target:FeatureTarget;date?:number;touch:boolean;
  error:(error:unknown)=>void;
}
export interface FeatureSnapshotFrame extends HTMLIFrameElement{featureSnapshotHost?:FeatureSnapshotHost;disposeSnapshot?:()=>void}

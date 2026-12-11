import {blankSheet,key,type Table,type Workbook} from '../src/model';

export function reheatFixture(count=2){
  const meals=blankSheet('Meals',6,5),frozen=blankSheet('Meat + Meals',6,4);
  const table=(id:string,name:string,sheet:typeof meals,labels:string[]):Table=>({
    id,name,sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,count+1).map(row=>row.id),
    columns:labels.map((name,index)=>({id:id+'-field-'+index,column:sheet.columns[index].id,name}))
  });
  const mt=table('meals','Meals',meals,['Meal','Date','Portions','Calories']),ft=table('frozen','FrozenMeals23',frozen,['Meal','Date','Reheat instructions']);
  const book:Workbook={schema:1,id:'reheat-test',revision:0,title:'Disposable fixture',sheets:[meals,frozen],tables:[mt,ft],names:[],pickerSources:{}};
  for(const [sheet,t]of [[meals,mt],[frozen,ft]] as const){
    for(const field of t.columns)sheet.cells[key(t.header,field.column)]={value:field.name};
    for(let i=0;i<count;i++){
      sheet.cells[key(t.rows[i],t.columns[0].column)]={value:'Example '+i};
      sheet.cells[key(t.rows[i],t.columns[1].column)]={value:46000+i,format:{number:'date'}};
    }
  }
  for(let i=0;i<count;i++)frozen.cells[key(ft.rows[i],ft.columns[2].column)]={value:'Instructions '+i};
  return{book,meals,frozen,mt,ft};
}

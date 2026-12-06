import {blankSheet,key,setInput,uid,type Workbook} from '../../src/model';
import type {MealFormulaFields} from '../../src/meals-formula-update';

export function mealFormulaFixture(){
  const sheet=blankSheet('Invented Meals',22,20),ingredients=blankSheet('Invented Ingredients',5,10),conversion=blankSheet('Invented Convert',4,3);
  const book:Workbook={schema:1,id:uid(),title:'Synthetic recipe classification',revision:0,sheets:[sheet,ingredients,conversion],tables:[],names:[],pickerSources:{}};
  function table(name:string,s:typeof sheet,names:string[],records:number){
    const table={id:uid(),name,sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,records+1).map(row=>row.id),columns:names.map((name,i)=>({id:uid(),name,column:s.columns[i].id}))};
    book.tables.push(table);for(const field of table.columns)setInput(book,s,table.header,field.column,field.name);return table;
  }
  const density=table('Ingredients',ingredients,['Ingredients','Serving (g)','Conversion Amount','Conversion Unit','Calories2','Protein','Fat','Carbs','Sugar','Sodium'],2);
  book.references=[{id:uid(),name:'Invented Ingredients',kind:'list',table:density.id,column:density.columns[0].id,archivedRows:[]}];
  for(const [index,name]of ['Invented seed','Invented sauce'].entries()){
    const values=[name,50,1,'piece',2+index,.2+index*.1,.4+index*.2,.6+index*.3,.1+index*.05,10+index*5];
    values.forEach((value,i)=>ingredients.cells[key(density.rows[index],density.columns[i].column)]={value});
  }
  const units=table('Convert',conversion,['From Unit','To Unit','Conversion Factor'],2);
  [['g','g',1],['kg','g',1000]].forEach((values,index)=>values.forEach((value,i)=>conversion.cells[key(units.rows[index],units.columns[i].column)]={value}));
  const names=['Meal','Date','Portions','Ingredient','Amount (g)','Amount','Unit','OG unit','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','isMeal'];
  const meals=table('Meals',sheet,names,13),field=(name:string)=>meals.columns.find(field=>field.name===name)!;
  const fields:MealFormulaFields={table:meals.id,meal:field('Meal').id,portions:field('Portions').id,ingredient:field('Ingredient').id,amount:field('Amount (g)').id,marker:field('isMeal').id,nutrients:names.slice(8,14).map(name=>field(name).id),source:{table:density.id,label:density.columns[0].id,nutrients:density.columns.slice(4).map(field=>field.id)}};
  const put=(index:number,name:string,input:string)=>setInput(book,sheet,meals.rows[index],field(name).column,input);
  for(const [index,name,yieldValue]of [[0,'Invented base','4'],[4,'Invented topping A','2'],[6,'Invented topping B','2'],[8,'Invented legacy blank yield',''],[10,'Invented final','1']] as const){
    put(index,'Meal',name);put(index,'Portions',yieldValue);
  }
  const add=(index:number,source:number,amount:number,unit='g')=>{
    sheet.cells[key(meals.rows[index],field('Ingredient').column)]={binding:{table:density.id,row:density.rows[source],column:density.columns[0].id},note:'Invented ingredient note',format:{wrap:false}};
    put(index,'Amount',String(amount));put(index,'Unit',unit);
  };
  add(1,0,100);add(2,0,50);add(3,1,25);add(5,0,20);add(7,0,30);add(9,0,5);add(11,1,40);add(12,1,10);
  put(3,'Date','Recipe instructions\nKeep this text');put(3,'Portions','Informal recipe notes');
  for(const row of meals.rows){
    setInput(book,sheet,row,field('isMeal').column,'=[@Meal]<>""');
    setInput(book,sheet,row,field('OG unit').column,'=XLOOKUP([@Ingredient],Ingredients[Ingredients],Ingredients[Conversion Unit],"")');
    setInput(book,sheet,row,field('Amount (g)').column,'=IF([@Amount]="","",IF([@Unit]=[@[OG unit]],[@Amount]/XLOOKUP([@Ingredient],Ingredients[Ingredients],Ingredients[Conversion Amount],1)*XLOOKUP([@Ingredient],Ingredients[Ingredients],Ingredients[Serving (g)],0),[@Amount]*XLOOKUP([@Unit],Convert[From Unit],Convert[Conversion Factor],0)))');
    for(const [index,name]of names.slice(8,14).entries()){
      const source=density.columns[index+4].name,ref=`[${name}]`;
      setInput(book,sheet,row,field(name).column,`=IF([@isMeal],LET(r,ROW()-ROW(INDEX(Meals[Meal],1,1))+1,nextMealRel,XMATCH(TRUE,INDEX(Meals[isMeal],r+1):INDEX(Meals[isMeal],ROWS(Meals[isMeal])),0),endRow,IF(ISNUMBER(nextMealRel),r+nextMealRel-1,ROWS(Meals[isMeal])),SUM(INDEX(Meals${ref},r+1):INDEX(Meals${ref},endRow))/[@Portions]),[@[Amount (g)]]*XLOOKUP([@Ingredient],Ingredients[Ingredients],Ingredients[${source}],0))`);
    }
  }
  sheet.groups.push({id:uid(),axis:'row',kind:'summary',members:meals.rows.slice(0,8),label:'Invented complete recipe',collapsed:false},
    {id:uid(),axis:'row',kind:'summary',members:meals.rows.slice(2,4),label:'Invented component',collapsed:true},
    {id:uid(),axis:'row',kind:'summary',members:meals.rows.slice(4,6),label:'Invented independently portioned topping',collapsed:false});
  sheet.cells[key(sheet.rows[20].id,sheet.columns[18].id)]={value:'Unrelated invented cell',note:'Must survive',format:{wrap:false}};
  return{book,sheet,meals,ingredients,density,conversion,units,fields,field,put};
}

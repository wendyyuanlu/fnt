# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: recovery-workspace.spec.ts >> reviewed Ingredients import preserves data first and applies its exact target
- Location: tests\browser\recovery-workspace.spec.ts:538:77

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 0
+ Received  + 5

@@ -2375,10 +2375,15 @@
        ],
        "supporting": true,
        "validations": Array [],
      },
    ],
+   "tableActivity": Object {
+     "2764177b-0a29-4b0b-8718-4b9181ed32f0": Object {
+       "visits": 1,
+     },
+   },
    "tables": Array [
      Object {
        "columns": Array [
          Object {
            "column": "ff7dec03-2cbf-464e-abe4-be42fabb4be6",
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - complementary "Prototype safety" [ref=e2]:
    - strong [ref=e3]: Recovery prototype
    - generic [ref=e4]: Synthetic records only · Proposed experience · No live GitHub, sync or photo transfer
    - button "Backups & recovery" [ref=e5] [cursor=pointer]
  - generic [ref=e6]:
    - banner [ref=e7]:
      - generic [ref=e8]: Synthetic prototype saved locally - live sync disabled
      - generic [ref=e9]:
        - button "Save locally" [ref=e10] [cursor=pointer]
        - button "Backups & recovery" [ref=e11] [cursor=pointer]
    - navigation "Spreadsheet tools" [ref=e12]:
      - generic [ref=e13]:
        - button "Undo" [disabled] [ref=e14]
        - button "Redo" [disabled] [ref=e17]
        - separator [ref=e20]
        - button "Ingredients TABLE" [ref=e21] [cursor=pointer]
        - button "Convert table" [ref=e24] [cursor=pointer]
        - separator [ref=e27]
        - button "Bold" [ref=e28] [cursor=pointer]
        - button "Italic" [ref=e31] [cursor=pointer]
        - button "Underline" [ref=e34] [cursor=pointer]
        - button "Strikethrough" [ref=e37] [cursor=pointer]
        - button "Wrap text" [ref=e40] [cursor=pointer]
        - button "Text color" [ref=e43] [cursor=pointer]
        - button "Cell background color" [ref=e49] [cursor=pointer]
        - button "123" [ref=e55] [cursor=pointer]
        - separator [ref=e56]
        - button "Assign DD" [ref=e57] [cursor=pointer]
        - separator [ref=e61]
        - button "Group controls" [ref=e62] [cursor=pointer]
        - group "Summary group controls" [ref=e67]:
          - button "Create summary group" [ref=e68] [cursor=pointer]
          - button "Add summary group" [disabled] [ref=e71]
        - button "Create/remove plain group" [ref=e74] [cursor=pointer]
        - button "Rows & columns" [ref=e77] [cursor=pointer]
        - separator [ref=e80]
        - button "Find / replace" [ref=e81] [cursor=pointer]
        - button "Copy" [ref=e84] [cursor=pointer]
        - button "Cut" [ref=e87] [cursor=pointer]
        - button "Paste" [ref=e90] [cursor=pointer]
        - button "Fill down" [ref=e93] [cursor=pointer]
        - separator [ref=e96]
        - button "Pin selected columns" [ref=e97] [cursor=pointer]
        - button "Add to group" [ref=e100] [cursor=pointer]
        - button "Add/remove Hypo tag" [ref=e103] [cursor=pointer]
        - button "Hypo tag styling" [ref=e107] [cursor=pointer]
        - button "View/hide hypo rows/columns" [ref=e111] [cursor=pointer]
        - separator [ref=e114]
        - button "Convert to table" [ref=e115] [cursor=pointer]
        - button "Move to top" [disabled] [ref=e118]
        - button "Table manager" [ref=e121] [cursor=pointer]
        - button "Meal / day" [ref=e124] [cursor=pointer]
      - button "Arrange toolbar" [ref=e126] [cursor=pointer]
    - generic [ref=e130]:
      - generic [ref=e131]:
        - generic [ref=e132]: A1
        - generic [ref=e133]: fx
        - textbox "Cell value or formula" [ref=e134]: Ingredient
      - generic "Spreadsheet, use arrow keys to navigate" [ref=e136]:
        - grid "Ingredients" [ref=e137]:
          - rowgroup [ref=e152]:
            - row [ref=e153]:
              - columnheader "Table selection Insert column before A" [ref=e154] [cursor=pointer]:
                - group "Table selection" [ref=e155]:
                  - button "Table-constrained header selection" [ref=e156]
                  - button "Table selection target" [ref=e160]
                - button "Insert column before A" [ref=e163]: +
              - columnheader "A Move selected columns Insert column after A Resize column A" [ref=e164] [cursor=pointer]:
                - generic [ref=e165]: A
                - button "Move selected columns"
                - button "Insert column after A" [ref=e166]: +
                - button "Resize column A" [ref=e167]
              - columnheader "B Move selected columns Insert column after B Resize column B" [ref=e168] [cursor=pointer]:
                - generic [ref=e169]: B
                - button "Move selected columns"
                - button "Insert column after B" [ref=e170]: +
                - button "Resize column B" [ref=e171]
              - columnheader "C Move selected columns Insert column after C Resize column C" [ref=e172] [cursor=pointer]:
                - generic [ref=e173]: C
                - button "Move selected columns"
                - button "Insert column after C" [ref=e174]: +
                - button "Resize column C" [ref=e175]
              - columnheader "D Move selected columns Insert column after D Resize column D" [ref=e176] [cursor=pointer]:
                - generic [ref=e177]: D
                - button "Move selected columns"
                - button "Insert column after D" [ref=e178]: +
                - button "Resize column D" [ref=e179]
              - columnheader "E Move selected columns Insert column after E Resize column E" [ref=e180] [cursor=pointer]:
                - generic [ref=e181]: E
                - button "Move selected columns"
                - button "Insert column after E" [ref=e182]: +
                - button "Resize column E" [ref=e183]
              - columnheader "F Move selected columns Insert column after F Resize column F" [ref=e184] [cursor=pointer]:
                - generic [ref=e185]: F
                - button "Move selected columns"
                - button "Insert column after F" [ref=e186]: +
                - button "Resize column F" [ref=e187]
              - columnheader "G Move selected columns Insert column after G Resize column G" [ref=e188] [cursor=pointer]:
                - generic [ref=e189]: G
                - button "Move selected columns"
                - button "Insert column after G" [ref=e190]: +
                - button "Resize column G" [ref=e191]
              - columnheader "H Move selected columns Insert column after H Resize column H" [ref=e192] [cursor=pointer]:
                - generic [ref=e193]: H
                - button "Move selected columns"
                - button "Insert column after H" [ref=e194]: +
                - button "Resize column H" [ref=e195]
              - columnheader "I Move selected columns Insert column after I Resize column I" [ref=e196] [cursor=pointer]:
                - generic [ref=e197]: I
                - button "Move selected columns"
                - button "Insert column after I" [ref=e198]: +
                - button "Resize column I" [ref=e199]
              - columnheader "J Move selected columns Insert column after J Resize column J" [ref=e200] [cursor=pointer]:
                - generic [ref=e201]: J
                - button "Move selected columns"
                - button "Insert column after J" [ref=e202]: +
                - button "Resize column J" [ref=e203]
              - columnheader "K Move selected columns Insert column after K Resize column K" [ref=e204] [cursor=pointer]:
                - generic [ref=e205]: K
                - button "Move selected columns"
                - button "Insert column after K" [ref=e206]: +
                - button "Resize column K" [ref=e207]
              - columnheader "L Move selected columns Insert column after L Resize column L" [ref=e208] [cursor=pointer]:
                - generic [ref=e209]: L
                - button "Move selected columns"
                - button "Insert column after L" [ref=e210]: +
                - button "Resize column L" [ref=e211]
          - rowgroup [ref=e212]:
            - row [ref=e213]:
              - rowheader "1 Move row 1 Insert row after 1 Insert row before 1 Resize row 1" [ref=e214] [cursor=pointer]:
                - generic [ref=e215]: "1"
                - button "Move row 1"
                - button "Insert row after 1" [ref=e216]: +
                - button "Insert row before 1" [ref=e217]: +
                - button "Resize row 1" [ref=e218]
              - gridcell "Ingredient Drag to fill" [ref=e219]:
                - generic [ref=e220]: Ingredient
                - button "Drag to fill" [ref=e221]
              - gridcell "Serving (g)" [ref=e222]
              - gridcell "Calories (kcal)" [ref=e224]
              - gridcell "Protein (g)" [ref=e226]
              - gridcell "Conversion Unit" [ref=e228]
              - gridcell "Calories per g" [ref=e230]
              - gridcell [ref=e232]
              - gridcell [ref=e233]
              - gridcell [ref=e234]
              - gridcell [ref=e235]
              - gridcell [ref=e236]
              - gridcell [ref=e237]
            - row [ref=e238]:
              - rowheader "2 Move row 2 Insert row after 2 Resize row 2" [ref=e239] [cursor=pointer]:
                - generic [ref=e240]: "2"
                - button "Move row 2"
                - button "Insert row after 2" [ref=e241]: +
                - button "Resize row 2" [ref=e242]
              - gridcell "Rolled oats" [ref=e243]
              - gridcell "40" [ref=e245]
              - gridcell "150" [ref=e247]
              - gridcell "5" [ref=e249]
              - gridcell "cup" [ref=e251]
              - gridcell "3.75" [ref=e253]
              - gridcell [ref=e255]
              - gridcell [ref=e256]
              - gridcell [ref=e257]
              - gridcell [ref=e258]
              - gridcell [ref=e259]
              - gridcell [ref=e260]
            - row [ref=e261]:
              - rowheader "3 Move row 3 Insert row after 3 Resize row 3" [ref=e262] [cursor=pointer]:
                - generic [ref=e263]: "3"
                - button "Move row 3"
                - button "Insert row after 3" [ref=e264]: +
                - button "Resize row 3" [ref=e265]
              - gridcell "Greek yogurt" [ref=e266]
              - gridcell "170" [ref=e268]
              - gridcell "100" [ref=e270]
              - gridcell "17" [ref=e272]
              - gridcell "tub" [ref=e274]
              - gridcell "0.58823529412" [ref=e276]
              - gridcell [ref=e278]
              - gridcell [ref=e279]
              - gridcell [ref=e280]
              - gridcell [ref=e281]
              - gridcell [ref=e282]
              - gridcell [ref=e283]
            - row [ref=e284]:
              - rowheader "4 Move row 4 Insert row after 4 Resize row 4" [ref=e285] [cursor=pointer]:
                - generic [ref=e286]: "4"
                - button "Move row 4"
                - button "Insert row after 4" [ref=e287]: +
                - button "Resize row 4" [ref=e288]
              - gridcell "Blueberries" [ref=e289]
              - gridcell "100" [ref=e291]
              - gridcell "57" [ref=e293]
              - gridcell "0.7" [ref=e295]
              - gridcell "g" [ref=e297]
              - gridcell "0.57" [ref=e299]
              - gridcell [ref=e301]
              - gridcell [ref=e302]
              - gridcell [ref=e303]
              - gridcell [ref=e304]
              - gridcell [ref=e305]
              - gridcell [ref=e306]
            - row [ref=e307]:
              - rowheader "5 Move row 5 Insert row after 5 Resize row 5" [ref=e308] [cursor=pointer]:
                - generic [ref=e309]: "5"
                - button "Move row 5"
                - button "Insert row after 5" [ref=e310]: +
                - button "Resize row 5" [ref=e311]
              - gridcell "Red lentils" [ref=e312]
              - gridcell "100" [ref=e314]
              - gridcell "116" [ref=e316]
              - gridcell "9" [ref=e318]
              - gridcell "g" [ref=e320]
              - gridcell "1.16" [ref=e322]
              - gridcell [ref=e324]
              - gridcell [ref=e325]
              - gridcell [ref=e326]
              - gridcell [ref=e327]
              - gridcell [ref=e328]
              - gridcell [ref=e329]
            - row [ref=e330]:
              - rowheader "6 Move row 6 Insert row after 6 Resize row 6" [ref=e331] [cursor=pointer]:
                - generic [ref=e332]: "6"
                - button "Move row 6"
                - button "Insert row after 6" [ref=e333]: +
                - button "Resize row 6" [ref=e334]
              - gridcell "Brown rice" [ref=e335]
              - gridcell "100" [ref=e337]
              - gridcell "123" [ref=e339]
              - gridcell "2.7" [ref=e341]
              - gridcell "g" [ref=e343]
              - gridcell "1.23" [ref=e345]
              - gridcell [ref=e347]
              - gridcell [ref=e348]
              - gridcell [ref=e349]
              - gridcell [ref=e350]
              - gridcell [ref=e351]
              - gridcell [ref=e352]
            - row [ref=e353]:
              - rowheader "7 Move row 7 Insert row after 7 Resize row 7" [ref=e354] [cursor=pointer]:
                - generic [ref=e355]: "7"
                - button "Move row 7"
                - button "Insert row after 7" [ref=e356]: +
                - button "Resize row 7" [ref=e357]
              - gridcell "Chickpeas" [ref=e358]
              - gridcell "100" [ref=e360]
              - gridcell "164" [ref=e362]
              - gridcell "8.9" [ref=e364]
              - gridcell "g" [ref=e366]
              - gridcell "1.64" [ref=e368]
              - gridcell [ref=e370]
              - gridcell [ref=e371]
              - gridcell [ref=e372]
              - gridcell [ref=e373]
              - gridcell [ref=e374]
              - gridcell [ref=e375]
            - row [ref=e376]:
              - rowheader "8 Move row 8 Insert row after 8 Resize row 8" [ref=e377] [cursor=pointer]:
                - generic [ref=e378]: "8"
                - button "Move row 8"
                - button "Insert row after 8" [ref=e379]: +
                - button "Resize row 8" [ref=e380]
              - gridcell "Baby spinach" [ref=e381]
              - gridcell "30" [ref=e383]
              - gridcell "7" [ref=e385]
              - gridcell "0.9" [ref=e387]
              - gridcell "cup" [ref=e389]
              - gridcell "0.23333333333" [ref=e391]
              - gridcell [ref=e393]
              - gridcell [ref=e394]
              - gridcell [ref=e395]
              - gridcell [ref=e396]
              - gridcell [ref=e397]
              - gridcell [ref=e398]
            - row [ref=e399]:
              - rowheader "9 Move row 9 Insert row after 9 Resize row 9" [ref=e400] [cursor=pointer]:
                - generic [ref=e401]: "9"
                - button "Move row 9"
                - button "Insert row after 9" [ref=e402]: +
                - button "Resize row 9" [ref=e403]
              - gridcell "Salmon" [ref=e404]
              - gridcell "100" [ref=e406]
              - gridcell "208" [ref=e408]
              - gridcell "20" [ref=e410]
              - gridcell "g" [ref=e412]
              - gridcell "2.08" [ref=e414]
              - gridcell [ref=e416]
              - gridcell [ref=e417]
              - gridcell [ref=e418]
              - gridcell [ref=e419]
              - gridcell [ref=e420]
              - gridcell [ref=e421]
            - row [ref=e422]:
              - rowheader "10 Move row 10 Insert row after 10 Resize row 10" [ref=e423] [cursor=pointer]:
                - generic [ref=e424]: "10"
                - button "Move row 10"
                - button "Insert row after 10" [ref=e425]: +
                - button "Resize row 10" [ref=e426]
              - gridcell "Avocado" [ref=e427]
              - gridcell "100" [ref=e429]
              - gridcell "160" [ref=e431]
              - gridcell "2" [ref=e433]
              - gridcell "g" [ref=e435]
              - gridcell "1.6" [ref=e437]
              - gridcell [ref=e439]
              - gridcell [ref=e440]
              - gridcell [ref=e441]
              - gridcell [ref=e442]
              - gridcell [ref=e443]
              - gridcell [ref=e444]
            - row [ref=e445]:
              - rowheader "11 Move row 11 Insert row after 11 Resize row 11" [ref=e446] [cursor=pointer]:
                - generic [ref=e447]: "11"
                - button "Move row 11"
                - button "Insert row after 11" [ref=e448]: +
                - button "Resize row 11" [ref=e449]
              - gridcell "Olive oil" [ref=e450]
              - gridcell "14" [ref=e452]
              - gridcell "119" [ref=e454]
              - gridcell "0" [ref=e456]
              - gridcell "tbsp" [ref=e458]
              - gridcell "8.5" [ref=e460]
              - gridcell [ref=e462]
              - gridcell [ref=e463]
              - gridcell [ref=e464]
              - gridcell [ref=e465]
              - gridcell [ref=e466]
              - gridcell [ref=e467]
            - row [ref=e468]:
              - rowheader "12 Move row 12 Insert row after 12 Resize row 12" [ref=e469] [cursor=pointer]:
                - generic [ref=e470]: "12"
                - button "Move row 12"
                - button "Insert row after 12" [ref=e471]: +
                - button "Resize row 12" [ref=e472]
              - gridcell "Egg" [ref=e473]
              - gridcell "50" [ref=e475]
              - gridcell "72" [ref=e477]
              - gridcell "6.3" [ref=e479]
              - gridcell "each" [ref=e481]
              - gridcell "1.44" [ref=e483]
              - gridcell [ref=e485]
              - gridcell [ref=e486]
              - gridcell [ref=e487]
              - gridcell [ref=e488]
              - gridcell [ref=e489]
              - gridcell [ref=e490]
            - row [ref=e491]:
              - rowheader "13 Move row 13 Insert row after 13 Resize row 13" [ref=e492] [cursor=pointer]:
                - generic [ref=e493]: "13"
                - button "Move row 13"
                - button "Insert row after 13" [ref=e494]: +
                - button "Resize row 13" [ref=e495]
              - gridcell "Tofu" [ref=e496]
              - gridcell "100" [ref=e498]
              - gridcell "144" [ref=e500]
              - gridcell "17" [ref=e502]
              - gridcell "g" [ref=e504]
              - gridcell "1.44" [ref=e506]
              - gridcell [ref=e508]
              - gridcell [ref=e509]
              - gridcell [ref=e510]
              - gridcell [ref=e511]
              - gridcell [ref=e512]
              - gridcell [ref=e513]
            - row [ref=e514]:
              - rowheader "14 Move row 14 Insert row after 14 Resize row 14" [ref=e515] [cursor=pointer]:
                - generic [ref=e516]: "14"
                - button "Move row 14"
                - button "Insert row after 14" [ref=e517]: +
                - button "Resize row 14" [ref=e518]
              - gridcell "Demo imported ingredients 1" [ref=e519]
              - gridcell [ref=e521]
              - gridcell [ref=e522]
              - gridcell [ref=e523]
              - gridcell [ref=e524]
              - gridcell [ref=e525]
              - gridcell [ref=e526]
              - gridcell [ref=e527]
              - gridcell [ref=e528]
              - gridcell [ref=e529]
              - gridcell [ref=e530]
              - gridcell [ref=e531]
            - row [ref=e532]:
              - rowheader "15 Move row 15 Insert row after 15 Resize row 15" [ref=e533] [cursor=pointer]:
                - generic [ref=e534]: "15"
                - button "Move row 15"
                - button "Insert row after 15" [ref=e535]: +
                - button "Resize row 15" [ref=e536]
              - gridcell "Demo imported ingredients 2" [ref=e537]
              - gridcell [ref=e539]
              - gridcell [ref=e540]
              - gridcell [ref=e541]
              - gridcell [ref=e542]
              - gridcell [ref=e543]
              - gridcell [ref=e544]
              - gridcell [ref=e545]
              - gridcell [ref=e546]
              - gridcell [ref=e547]
              - gridcell [ref=e548]
              - gridcell [ref=e549]
            - row [ref=e550]:
              - rowheader "16 Move row 16 Insert row after 16 Resize row 16" [ref=e551] [cursor=pointer]:
                - generic [ref=e552]: "16"
                - button "Move row 16"
                - button "Insert row after 16" [ref=e553]: +
                - button "Resize row 16" [ref=e554]
              - gridcell "Demo imported ingredients 3" [ref=e555]
              - gridcell [ref=e557]
              - gridcell [ref=e558]
              - gridcell [ref=e559]
              - gridcell [ref=e560]
              - gridcell [ref=e561]
              - gridcell [ref=e562]
              - gridcell [ref=e563]
              - gridcell [ref=e564]
              - gridcell [ref=e565]
              - gridcell [ref=e566]
              - gridcell [ref=e567]
            - row [ref=e568]:
              - rowheader "17 Move row 17 Insert row after 17 Resize row 17" [ref=e569] [cursor=pointer]:
                - generic [ref=e570]: "17"
                - button "Move row 17"
                - button "Insert row after 17" [ref=e571]: +
                - button "Resize row 17" [ref=e572]
              - gridcell [ref=e573]
              - gridcell [ref=e574]
              - gridcell [ref=e575]
              - gridcell [ref=e576]
              - gridcell [ref=e577]
              - gridcell [ref=e578]
              - gridcell [ref=e579]
              - gridcell [ref=e580]
              - gridcell [ref=e581]
              - gridcell [ref=e582]
              - gridcell [ref=e583]
              - gridcell [ref=e584]
            - row [ref=e585]:
              - rowheader "18 Move row 18 Insert row after 18 Resize row 18" [ref=e586] [cursor=pointer]:
                - generic [ref=e587]: "18"
                - button "Move row 18"
                - button "Insert row after 18" [ref=e588]: +
                - button "Resize row 18" [ref=e589]
              - gridcell [ref=e590]
              - gridcell [ref=e591]
              - gridcell [ref=e592]
              - gridcell [ref=e593]
              - gridcell [ref=e594]
              - gridcell [ref=e595]
              - gridcell [ref=e596]
              - gridcell [ref=e597]
              - gridcell [ref=e598]
              - gridcell [ref=e599]
              - gridcell [ref=e600]
              - gridcell [ref=e601]
            - row [ref=e602]:
              - rowheader "19 Move row 19 Insert row after 19 Resize row 19" [ref=e603] [cursor=pointer]:
                - generic [ref=e604]: "19"
                - button "Move row 19"
                - button "Insert row after 19" [ref=e605]: +
                - button "Resize row 19" [ref=e606]
              - gridcell [ref=e607]
              - gridcell [ref=e608]
              - gridcell [ref=e609]
              - gridcell [ref=e610]
              - gridcell [ref=e611]
              - gridcell [ref=e612]
              - gridcell [ref=e613]
              - gridcell [ref=e614]
              - gridcell [ref=e615]
              - gridcell [ref=e616]
              - gridcell [ref=e617]
              - gridcell [ref=e618]
            - row [ref=e619]:
              - rowheader "20 Move row 20 Insert row after 20 Resize row 20" [ref=e620] [cursor=pointer]:
                - generic [ref=e621]: "20"
                - button "Move row 20"
                - button "Insert row after 20" [ref=e622]: +
                - button "Resize row 20" [ref=e623]
              - gridcell [ref=e624]
              - gridcell [ref=e625]
              - gridcell [ref=e626]
              - gridcell [ref=e627]
              - gridcell [ref=e628]
              - gridcell [ref=e629]
              - gridcell [ref=e630]
              - gridcell [ref=e631]
              - gridcell [ref=e632]
              - gridcell [ref=e633]
              - gridcell [ref=e634]
              - gridcell [ref=e635]
            - row [ref=e636]:
              - rowheader "21 Move row 21 Insert row after 21 Resize row 21" [ref=e637] [cursor=pointer]:
                - generic [ref=e638]: "21"
                - button "Move row 21"
                - button "Insert row after 21" [ref=e639]: +
                - button "Resize row 21" [ref=e640]
              - gridcell [ref=e641]
              - gridcell [ref=e642]
              - gridcell [ref=e643]
              - gridcell [ref=e644]
              - gridcell [ref=e645]
              - gridcell [ref=e646]
              - gridcell [ref=e647]
              - gridcell [ref=e648]
              - gridcell [ref=e649]
              - gridcell [ref=e650]
              - gridcell [ref=e651]
              - gridcell [ref=e652]
            - row [ref=e653]:
              - rowheader "22 Move row 22 Insert row after 22 Resize row 22" [ref=e654] [cursor=pointer]:
                - generic [ref=e655]: "22"
                - button "Move row 22"
                - button "Insert row after 22" [ref=e656]: +
                - button "Resize row 22" [ref=e657]
              - gridcell [ref=e658]
              - gridcell [ref=e659]
              - gridcell [ref=e660]
              - gridcell [ref=e661]
              - gridcell [ref=e662]
              - gridcell [ref=e663]
              - gridcell [ref=e664]
              - gridcell [ref=e665]
              - gridcell [ref=e666]
              - gridcell [ref=e667]
              - gridcell [ref=e668]
              - gridcell [ref=e669]
            - row [ref=e670]:
              - rowheader "23 Move row 23 Insert row after 23 Resize row 23" [ref=e671] [cursor=pointer]:
                - generic [ref=e672]: "23"
                - button "Move row 23"
                - button "Insert row after 23" [ref=e673]: +
                - button "Resize row 23" [ref=e674]
              - gridcell [ref=e675]
              - gridcell [ref=e676]
              - gridcell [ref=e677]
              - gridcell [ref=e678]
              - gridcell [ref=e679]
              - gridcell [ref=e680]
              - gridcell [ref=e681]
              - gridcell [ref=e682]
              - gridcell [ref=e683]
              - gridcell [ref=e684]
              - gridcell [ref=e685]
              - gridcell [ref=e686]
            - row [ref=e687]:
              - rowheader "24 Move row 24 Insert row after 24 Resize row 24" [ref=e688] [cursor=pointer]:
                - generic [ref=e689]: "24"
                - button "Move row 24"
                - button "Insert row after 24" [ref=e690]: +
                - button "Resize row 24" [ref=e691]
              - gridcell [ref=e692]
              - gridcell [ref=e693]
              - gridcell [ref=e694]
              - gridcell [ref=e695]
              - gridcell [ref=e696]
              - gridcell [ref=e697]
              - gridcell [ref=e698]
              - gridcell [ref=e699]
              - gridcell [ref=e700]
              - gridcell [ref=e701]
              - gridcell [ref=e702]
              - gridcell [ref=e703]
            - row [ref=e704]:
              - rowheader "25 Move row 25 Insert row after 25 Resize row 25" [ref=e705] [cursor=pointer]:
                - generic [ref=e706]: "25"
                - button "Move row 25"
                - button "Insert row after 25" [ref=e707]: +
                - button "Resize row 25" [ref=e708]
              - gridcell [ref=e709]
              - gridcell [ref=e710]
              - gridcell [ref=e711]
              - gridcell [ref=e712]
              - gridcell [ref=e713]
              - gridcell [ref=e714]
              - gridcell [ref=e715]
              - gridcell [ref=e716]
              - gridcell [ref=e717]
              - gridcell [ref=e718]
              - gridcell [ref=e719]
              - gridcell [ref=e720]
            - row [ref=e721]:
              - rowheader "26 Move row 26 Insert row after 26 Resize row 26" [ref=e722] [cursor=pointer]:
                - generic [ref=e723]: "26"
                - button "Move row 26"
                - button "Insert row after 26" [ref=e724]: +
                - button "Resize row 26" [ref=e725]
              - gridcell [ref=e726]
              - gridcell [ref=e727]
              - gridcell [ref=e728]
              - gridcell [ref=e729]
              - gridcell [ref=e730]
              - gridcell [ref=e731]
              - gridcell [ref=e732]
              - gridcell [ref=e733]
              - gridcell [ref=e734]
              - gridcell [ref=e735]
              - gridcell [ref=e736]
              - gridcell [ref=e737]
            - row [aria-hidden]:
              - gridcell
        - generic:
          - generic "Sticky table headers"
      - generic [ref=e738]:
        - generic [ref=e739]:
          - button "1 cells" [ref=e740] [cursor=pointer]
          - generic [ref=e741]: Sheet selection
        - generic [ref=e742]:
          - button "One page" [ref=e743] [cursor=pointer]
          - button "Jump to top" [ref=e748] [cursor=pointer]: Top
          - button "Bottom" [ref=e751] [cursor=pointer]
          - button "Previous rows" [disabled] [ref=e754]
          - spinbutton "Jump to row" [ref=e757]: "1"
          - generic [ref=e758]: / 80
          - button "Next rows" [ref=e759] [cursor=pointer]
    - contentinfo "Workbook sheets" [ref=e762]:
      - generic [ref=e763]:
        - button "Ingredients" [ref=e764] [cursor=pointer]
        - button "Meals" [ref=e765] [cursor=pointer]
        - button "Master" [ref=e766] [cursor=pointer]
        - button "Notebook" [ref=e767] [cursor=pointer]
        - button "Units" [ref=e768] [cursor=pointer]
        - button "Food groups" [ref=e769] [cursor=pointer]
        - button "Add sheet" [ref=e770] [cursor=pointer]
      - button "Sheet settings" [ref=e774] [cursor=pointer]
      - button "Open DD" [ref=e777] [cursor=pointer]
  - dialog "Action not completed" [ref=e781]:
    - generic [ref=e782]:
      - button "Back to hub" [ref=e783] [cursor=pointer]
      - heading "Action not completed" [active] [level=1] [ref=e786]
      - button "Return to app" [ref=e787] [cursor=pointer]
    - main [ref=e790]:
      - generic [ref=e791]:
        - text: PROPOSED EXPERIENCE
        - generic [ref=e792]: Synthetic demo
      - alert [ref=e793]: Another tab changed this workbook. Your edits are still in memory. Download a backup before reloading.
      - paragraph [ref=e794]: No success receipt was recorded. No production data was accessed or changed.
    - button "Return and retry" [ref=e796] [cursor=pointer]
```

# Test source

```ts
  455 |   await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();
  456 |   const choices=await frame.locator('#selection-progress').textContent();
  457 |   await frame.locator('#submit-decision').click();
  458 |   await expect(modal(page).getByRole('heading',{name:'Apply merge to this device',exact:true})).toBeVisible();
  459 |   await modal(page).locator('[data-do=back]').click();
  460 |   await expect(frame.locator('#selection-progress')).toHaveText(choices!);expect(await savedBook(page)).toBe(before);
  461 | });
  462 | 
  463 | test('Compare applies only after its one external confirmation and preserves the source pair',async({page})=>{
  464 |   const before=await savedBook(page),original=await state(page),count=original.history.length;
  465 |   await modal(page).locator('[data-map=compare]').click();
  466 |   const frame=page.frameLocator('iframe[title="Compare versions"]');
  467 |   await expect(frame.locator('#totals')).toContainText('2 differences');
  468 |   await frame.locator('.bulk-disclosure > summary').click();
  469 |   await frame.locator('#bulk-buttons button[data-pick=right]').click();
  470 |   await frame.locator('#submit-decision').click();
  471 |   await expect(modal(page).getByRole('heading',{name:'Apply merge to this device',exact:true})).toBeVisible();
  472 |   expect(await savedBook(page)).toBe(before);expect((await state(page)).history.length).toBe(count);
  473 |   await modal(page).locator('[data-do=apply]').click();
  474 |   await expect(modal(page).getByRole('heading',{name:'Synthetic merge applied',exact:true})).toBeVisible();
  475 |   expect(await savedBook(page)).not.toBe(before);
  476 |   const after=await state(page);
  477 |   expect(after.history.length).toBe(count+1);
  478 |   expect(after.syncedCopy).toEqual(original.syncedCopy);
  479 | });
  480 | 
  481 | test('actual review choices and pinned sources survive reload for read-only reopening',async({page})=>{
  482 |   await modal(page).locator('[data-map=compare]').click();
  483 |   const frame=page.frameLocator('iframe[title="Compare versions"]');
  484 |   await expect(frame.locator('#totals')).toContainText('2 differences');
  485 |   await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();
  486 |   await frame.getByRole('button',{name:'Back to workbook',exact:true}).click();
  487 |   const records=(await state(page)).reviews;
  488 |   expect(records.length).toBeGreaterThan(0);expect(records.at(-1).review.view.choices).toHaveLength(2);
  489 |   await page.reload();await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[data-do=previous-auto]').click();
  490 |   await modal(page).locator('[data-do=review-0]').click();
  491 |   await expect(frame.locator('header.top h1')).toContainText('read-only');
  492 |   await expect(frame.locator('#source-auth-note')).toContainText('Preserved source pair');
  493 |   await expect(frame.locator('#source-auth-note a')).toHaveCount(0);
  494 |   await expect(frame.locator('#selection-progress')).toContainText('2');
  495 |   await expect(frame.locator('#apply-selection')).toBeDisabled();
  496 |   expect((await state(page)).reviews).toEqual(records);
  497 | });
  498 | 
  499 | test('native selected packages retain mixed assets and require a same-name byte choice before Apply',async({page})=>{
  500 |   const left=(await state(page)).backups[0],right=structuredClone(left);
  501 |   left.missingPhotos=['genuinely-missing.png'];right.missingPhotos=[...left.missingPhotos];left.requiredPhotos=7;right.requiredPhotos=7;
  502 |   const sheet=right.book.sheets[0];sheet.cells[`${sheet.rows[1].id}:${sheet.columns[2].id}`].value=167;
  503 |   right.assets[0].data='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aE1kAAAAASUVORK5CYII=';
  504 |   const original=right.assets.find((asset:{kind:string})=>asset.kind==='excel');right.assets.push({...original,name:'retained-right.xlsx'});
  505 |   await modal(page).locator('[data-map=compare]').click();
  506 |   const frame=page.frameLocator('iframe[title="Compare versions"]');
  507 |   await expect(frame.locator('#totals')).not.toContainText('Reading');
  508 |   await frame.locator('#left-file').setInputFiles({name:'chosen-left.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(left))});
  509 |   await frame.locator('#right-file').setInputFiles({name:'chosen-right.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(right))});
  510 |   await expect(frame.locator('#totals')).toContainText('1 difference');
  511 |   await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();await frame.locator('#submit-decision').click();
  512 |   await expect(modal(page).locator('[data-do=apply]')).toBeDisabled();
  513 |   await expect(modal(page).locator('.recovery-note').filter({hasText:'photo files unavailable'})).toHaveCount(1);
  514 |   await expect(modal(page).locator('.recovery-note').filter({hasText:'photo files unavailable'})).toContainText('genuinely-missing.png');
  515 |   await expect(modal(page).locator('.recovery-note').filter({hasText:'photo files unavailable'})).not.toContainText(left.assets[0].name);
  516 |   await expect(modal(page).locator('.recovery-note').filter({hasText:'awaiting a source choice, not missing'})).toHaveCount(1);
  517 |   await modal(page).locator('[data-asset][value=left]').check();
  518 |   await modal(page).locator('[data-remote]').uncheck();await modal(page).locator('[data-do=apply]').click();
  519 |   await expect(modal(page).getByRole('heading',{name:'Synthetic merge applied',exact:true})).toBeVisible();
  520 |   const after=await state(page);
  521 |   expect(after.currentPackage.assets.find((asset:{name:string})=>asset.name===left.assets[0].name).data).toBe(left.assets[0].data);
  522 |   expect(after.currentPackage.assets.some((asset:{name:string})=>asset.name==='retained-right.xlsx')).toBe(true);
  523 |   expect(after.currentPackage.missingPhotos).toEqual(['genuinely-missing.png']);
  524 |   expect(after.reviews.at(-1).stage).toBe('applied');expect(after.autoSync).toBe(false);
  525 | });
  526 | 
  527 | test('Excel import/export and originals stay discoverable outside primary recovery intents',async({page})=>{
  528 |   await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();
  529 |   await modal(page).locator('[data-do=import]').click();
  530 |   await expect(modal(page).locator('[data-do=ingredients]')).toBeVisible();await expect(modal(page).locator('[data-do=meals]')).toBeVisible();await expect(modal(page).locator('[data-do=master]')).toBeVisible();
  531 |   await modal(page).locator('[data-do=back]').click();await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();
  532 |   await modal(page).locator('[data-do=export]').click();
  533 |   await expect(modal(page).locator('[data-do=original]')).toBeVisible();
  534 |   await modal(page).locator('[data-do=embedded]').click();await expect(modal(page)).toContainText('export-time Excel snapshot');
  535 |   await expect(modal(page).locator('[data-file]')).toHaveCount(1);
  536 | });
  537 | 
  538 | for(const target of ['Ingredients','Meals','Master','Replace all'] as const)test(`reviewed ${target} import preserves data first and applies its exact target`,async({page})=>{
  539 |   await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[name=sync-start][value=device]').check();
  540 |   await modal(page).locator('[data-do=enable-sync]').click();await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  541 |   const before:Workbook=JSON.parse(await savedBook(page)),old=await state(page);
  542 |   await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();await modal(page).locator('[data-do=import]').click();
  543 |   if(target==='Replace all')await modal(page).getByText('Advanced import',{exact:true}).click();
  544 |   await modal(page).locator(`[data-do=${target==='Replace all'?'replace':target.toLowerCase()}]`).click();
  545 |   await modal(page).locator('[data-do=choose]').click();
  546 |   if(target==='Master'){
  547 |     await expect(modal(page).locator('[data-do=apply]')).toHaveCount(0);expect(await savedBook(page)).toBe(JSON.stringify(before));
  548 |     await modal(page).locator('[data-do=resolve]').click();
  549 |   }
  550 |   if(target==='Meals')await expect(modal(page)).toContainText('Replace current Meals with 2');
  551 |   await modal(page).locator('[data-do=apply]').click();expect(await savedBook(page)).toBe(JSON.stringify(before));
  552 |   await modal(page).locator('[data-do=apply]').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  553 |   await expect(modal(page).getByRole('heading',{name:'Synthetic import applied',exact:true})).toBeVisible();
  554 |   const after:Workbook=JSON.parse(await savedBook(page)),next=await state(page);
> 555 |   expect(next.history).toHaveLength(old.history.length+1);expect(next.history[0].book).toEqual(before);
      |                                                                                        ^ Error: expect(received).toEqual(expected) // deep equality
  556 |   expect(next.autoSync).toBe(false);expect(next.connected).toBe(false);expect(next.syncedCopy).toEqual(old.syncedCopy);
  557 |   if(target==='Replace all'){
  558 |     expect(next.currentPackage.assets).toEqual([]);expect(next.currentPackage.missingPhotos).toHaveLength(6);
  559 |     expect(next.history[0].assets).toEqual(old.currentPackage.assets);
  560 |   }else{
  561 |     const sheet=after.sheets.find(s=>s.name===target)!,prior=before.sheets.find(s=>s.name===target)!;
  562 |     const table=after.tables.find(t=>t.sheet===sheet.id)!,priorTable=before.tables.find(t=>t.sheet===prior.id)!;
  563 |     expect(table.rows).toHaveLength(target==='Meals'?2:priorTable.rows.length+(target==='Ingredients'?3:4));
  564 |     for(const retained of before.sheets.filter(s=>s.name!==target))expect(after.sheets.find(s=>s.id===retained.id)).toEqual(retained);
  565 |     if(target==='Meals'){
  566 |       const archived=after.sheets.find(s=>s.name==='Meals_PreImport')!;
  567 |       expect(after.tables.find(t=>t.sheet===archived.id)!.rows).toHaveLength(priorTable.rows.length);
  568 |       const row=table.rows[0],food=sheet.cells[`${row}:${sheet.columns[1].id}`];
  569 |       expect(food.value).toBe('Baby spinach');
  570 |     }
  571 |     if(target==='Master')expect(sheet.cells[`${table.rows.at(-4)}:${sheet.columns[0].id}`].value).toBe('2026-11-28');
  572 |   }
  573 | });
  574 | 
  575 | for(const action of ['import','sample'] as const)test(`${action} preservation failure blocks replacement and retry does not duplicate application`,async({page})=>{
  576 |   const before=await savedBook(page),count=(await state(page)).history.length;
  577 |   if(action==='import'){
  578 |     await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();await modal(page).locator('[data-do=import]').click();
  579 |     await modal(page).locator('[data-do=ingredients]').click();await modal(page).locator('[data-do=choose]').click();await modal(page).locator('[data-do=apply]').click();
  580 |   }else{
  581 |     await modal(page).locator('details[data-review-only] > summary').click();await modal(page).locator('[data-do=sample]').click();
  582 |   }
  583 |   await failPreservation(page,count);await modal(page).locator('[data-do=apply]').click();
  584 |   await expect(modal(page).getByRole('heading',{name:'Action not completed',exact:true})).toBeVisible();
  585 |   expect(await savedBook(page)).toBe(before);expect((await state(page)).history).toHaveLength(count);
  586 |   await modal(page).locator('[data-do=retry]').click();
  587 |   await modal(page).locator('[data-do=apply]').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  588 |   await expect(modal(page).getByRole('heading',{name:action==='import'?'Synthetic import applied':'Backups & recovery',exact:true})).toBeVisible();
  589 |   expect((await state(page)).history).toHaveLength(count+1);expect(await savedBook(page)).not.toBe(before);
  590 | });
  591 | 
```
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
+     "b1a1edc4-5376-41b2-93a2-4718b3d37156": Object {
+       "visits": 1,
+     },
+   },
    "tables": Array [
      Object {
        "columns": Array [
          Object {
            "column": "66f69a78-2671-451c-896d-9364bbaa1a8f",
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
      - generic "Spreadsheet, use arrow keys to navigate" [ref=e132]:
        - grid "Ingredients" [ref=e133]:
          - rowgroup [ref=e148]:
            - row [ref=e149]:
              - columnheader "Table selection Insert column before A" [ref=e150] [cursor=pointer]:
                - group "Table selection" [ref=e151]:
                  - button "Table-constrained header selection" [ref=e152]
                  - button "Table selection target" [ref=e156]
                - button "Insert column before A" [ref=e159]: +
              - columnheader "A Move selected columns Insert column after A Resize column A" [ref=e160] [cursor=pointer]:
                - generic [ref=e161]: A
                - button "Move selected columns"
                - button "Insert column after A" [ref=e162]: +
                - button "Resize column A" [ref=e163]
              - columnheader "B Move selected columns Insert column after B Resize column B" [ref=e164] [cursor=pointer]:
                - generic [ref=e165]: B
                - button "Move selected columns"
                - button "Insert column after B" [ref=e166]: +
                - button "Resize column B" [ref=e167]
              - columnheader "C Move selected columns Insert column after C Resize column C" [ref=e168] [cursor=pointer]:
                - generic [ref=e169]: C
                - button "Move selected columns"
                - button "Insert column after C" [ref=e170]: +
                - button "Resize column C" [ref=e171]
              - columnheader "D Move selected columns Insert column after D Resize column D" [ref=e172] [cursor=pointer]:
                - generic [ref=e173]: D
                - button "Move selected columns"
                - button "Insert column after D" [ref=e174]: +
                - button "Resize column D" [ref=e175]
              - columnheader "E Move selected columns Insert column after E Resize column E" [ref=e176] [cursor=pointer]:
                - generic [ref=e177]: E
                - button "Move selected columns"
                - button "Insert column after E" [ref=e178]: +
                - button "Resize column E" [ref=e179]
              - columnheader "F Move selected columns Insert column after F Resize column F" [ref=e180] [cursor=pointer]:
                - generic [ref=e181]: F
                - button "Move selected columns"
                - button "Insert column after F" [ref=e182]: +
                - button "Resize column F" [ref=e183]
              - columnheader "G Move selected columns Insert column after G Resize column G" [ref=e184] [cursor=pointer]:
                - generic [ref=e185]: G
                - button "Move selected columns"
                - button "Insert column after G" [ref=e186]: +
                - button "Resize column G" [ref=e187]
              - columnheader "H Move selected columns Insert column after H Resize column H" [ref=e188] [cursor=pointer]:
                - generic [ref=e189]: H
                - button "Move selected columns"
                - button "Insert column after H" [ref=e190]: +
                - button "Resize column H" [ref=e191]
              - columnheader "I Move selected columns Insert column after I Resize column I" [ref=e192] [cursor=pointer]:
                - generic [ref=e193]: I
                - button "Move selected columns"
                - button "Insert column after I" [ref=e194]: +
                - button "Resize column I" [ref=e195]
              - columnheader "J Move selected columns Insert column after J Resize column J" [ref=e196] [cursor=pointer]:
                - generic [ref=e197]: J
                - button "Move selected columns"
                - button "Insert column after J" [ref=e198]: +
                - button "Resize column J" [ref=e199]
              - columnheader "K Move selected columns Insert column after K Resize column K" [ref=e200] [cursor=pointer]:
                - generic [ref=e201]: K
                - button "Move selected columns"
                - button "Insert column after K" [ref=e202]: +
                - button "Resize column K" [ref=e203]
              - columnheader "L Move selected columns Insert column after L Resize column L" [ref=e204] [cursor=pointer]:
                - generic [ref=e205]: L
                - button "Move selected columns"
                - button "Insert column after L" [ref=e206]: +
                - button "Resize column L" [ref=e207]
          - rowgroup [ref=e208]:
            - row [ref=e209]:
              - rowheader "1 Move row 1 Insert row after 1 Insert row before 1 Resize row 1" [ref=e210] [cursor=pointer]:
                - generic [ref=e211]: "1"
                - button "Move row 1"
                - button "Insert row after 1" [ref=e212]: +
                - button "Insert row before 1" [ref=e213]: +
                - button "Resize row 1" [ref=e214]
              - gridcell "Ingredient Drag to fill" [ref=e215]:
                - generic [ref=e216]: Ingredient
                - button "Drag to fill" [ref=e217]
              - gridcell "Serving (g)" [ref=e218]
              - gridcell "Calories (kcal)" [ref=e220]
              - gridcell "Protein (g)" [ref=e222]
              - gridcell "Conversion Unit" [ref=e224]
              - gridcell "Calories per g" [ref=e226]
              - gridcell [ref=e228]
              - gridcell [ref=e229]
              - gridcell [ref=e230]
              - gridcell [ref=e231]
              - gridcell [ref=e232]
              - gridcell [ref=e233]
            - row [ref=e234]:
              - rowheader "2 Move row 2 Insert row after 2 Resize row 2" [ref=e235] [cursor=pointer]:
                - generic [ref=e236]: "2"
                - button "Move row 2"
                - button "Insert row after 2" [ref=e237]: +
                - button "Resize row 2" [ref=e238]
              - gridcell "Rolled oats" [ref=e239]
              - gridcell "40" [ref=e241]
              - gridcell "150" [ref=e243]
              - gridcell "5" [ref=e245]
              - gridcell "cup" [ref=e247]
              - gridcell "3.75" [ref=e249]
              - gridcell [ref=e251]
              - gridcell [ref=e252]
              - gridcell [ref=e253]
              - gridcell [ref=e254]
              - gridcell [ref=e255]
              - gridcell [ref=e256]
            - row [ref=e257]:
              - rowheader "3 Move row 3 Insert row after 3 Resize row 3" [ref=e258] [cursor=pointer]:
                - generic [ref=e259]: "3"
                - button "Move row 3"
                - button "Insert row after 3" [ref=e260]: +
                - button "Resize row 3" [ref=e261]
              - gridcell "Greek yogurt" [ref=e262]
              - gridcell "170" [ref=e264]
              - gridcell "100" [ref=e266]
              - gridcell "17" [ref=e268]
              - gridcell "tub" [ref=e270]
              - gridcell "0.58823529412" [ref=e272]
              - gridcell [ref=e274]
              - gridcell [ref=e275]
              - gridcell [ref=e276]
              - gridcell [ref=e277]
              - gridcell [ref=e278]
              - gridcell [ref=e279]
            - row [ref=e280]:
              - rowheader "4 Move row 4 Insert row after 4 Resize row 4" [ref=e281] [cursor=pointer]:
                - generic [ref=e282]: "4"
                - button "Move row 4"
                - button "Insert row after 4" [ref=e283]: +
                - button "Resize row 4" [ref=e284]
              - gridcell "Blueberries" [ref=e285]
              - gridcell "100" [ref=e287]
              - gridcell "57" [ref=e289]
              - gridcell "0.7" [ref=e291]
              - gridcell "g" [ref=e293]
              - gridcell "0.57" [ref=e295]
              - gridcell [ref=e297]
              - gridcell [ref=e298]
              - gridcell [ref=e299]
              - gridcell [ref=e300]
              - gridcell [ref=e301]
              - gridcell [ref=e302]
            - row [ref=e303]:
              - rowheader "5 Move row 5 Insert row after 5 Resize row 5" [ref=e304] [cursor=pointer]:
                - generic [ref=e305]: "5"
                - button "Move row 5"
                - button "Insert row after 5" [ref=e306]: +
                - button "Resize row 5" [ref=e307]
              - gridcell "Red lentils" [ref=e308]
              - gridcell "100" [ref=e310]
              - gridcell "116" [ref=e312]
              - gridcell "9" [ref=e314]
              - gridcell "g" [ref=e316]
              - gridcell "1.16" [ref=e318]
              - gridcell [ref=e320]
              - gridcell [ref=e321]
              - gridcell [ref=e322]
              - gridcell [ref=e323]
              - gridcell [ref=e324]
              - gridcell [ref=e325]
            - row [ref=e326]:
              - rowheader "6 Move row 6 Insert row after 6 Resize row 6" [ref=e327] [cursor=pointer]:
                - generic [ref=e328]: "6"
                - button "Move row 6"
                - button "Insert row after 6" [ref=e329]: +
                - button "Resize row 6" [ref=e330]
              - gridcell "Brown rice" [ref=e331]
              - gridcell "100" [ref=e333]
              - gridcell "123" [ref=e335]
              - gridcell "2.7" [ref=e337]
              - gridcell "g" [ref=e339]
              - gridcell "1.23" [ref=e341]
              - gridcell [ref=e343]
              - gridcell [ref=e344]
              - gridcell [ref=e345]
              - gridcell [ref=e346]
              - gridcell [ref=e347]
              - gridcell [ref=e348]
            - row [ref=e349]:
              - rowheader "7 Move row 7 Insert row after 7 Resize row 7" [ref=e350] [cursor=pointer]:
                - generic [ref=e351]: "7"
                - button "Move row 7"
                - button "Insert row after 7" [ref=e352]: +
                - button "Resize row 7" [ref=e353]
              - gridcell "Chickpeas" [ref=e354]
              - gridcell "100" [ref=e356]
              - gridcell "164" [ref=e358]
              - gridcell "8.9" [ref=e360]
              - gridcell "g" [ref=e362]
              - gridcell "1.64" [ref=e364]
              - gridcell [ref=e366]
              - gridcell [ref=e367]
              - gridcell [ref=e368]
              - gridcell [ref=e369]
              - gridcell [ref=e370]
              - gridcell [ref=e371]
            - row [ref=e372]:
              - rowheader "8 Move row 8 Insert row after 8 Resize row 8" [ref=e373] [cursor=pointer]:
                - generic [ref=e374]: "8"
                - button "Move row 8"
                - button "Insert row after 8" [ref=e375]: +
                - button "Resize row 8" [ref=e376]
              - gridcell "Baby spinach" [ref=e377]
              - gridcell "30" [ref=e379]
              - gridcell "7" [ref=e381]
              - gridcell "0.9" [ref=e383]
              - gridcell "cup" [ref=e385]
              - gridcell "0.23333333333" [ref=e387]
              - gridcell [ref=e389]
              - gridcell [ref=e390]
              - gridcell [ref=e391]
              - gridcell [ref=e392]
              - gridcell [ref=e393]
              - gridcell [ref=e394]
            - row [ref=e395]:
              - rowheader "9 Move row 9 Insert row after 9 Resize row 9" [ref=e396] [cursor=pointer]:
                - generic [ref=e397]: "9"
                - button "Move row 9"
                - button "Insert row after 9" [ref=e398]: +
                - button "Resize row 9" [ref=e399]
              - gridcell "Salmon" [ref=e400]
              - gridcell "100" [ref=e402]
              - gridcell "208" [ref=e404]
              - gridcell "20" [ref=e406]
              - gridcell "g" [ref=e408]
              - gridcell "2.08" [ref=e410]
              - gridcell [ref=e412]
              - gridcell [ref=e413]
              - gridcell [ref=e414]
              - gridcell [ref=e415]
              - gridcell [ref=e416]
              - gridcell [ref=e417]
            - row [ref=e418]:
              - rowheader "10 Move row 10 Insert row after 10 Resize row 10" [ref=e419] [cursor=pointer]:
                - generic [ref=e420]: "10"
                - button "Move row 10"
                - button "Insert row after 10" [ref=e421]: +
                - button "Resize row 10" [ref=e422]
              - gridcell "Avocado" [ref=e423]
              - gridcell "100" [ref=e425]
              - gridcell "160" [ref=e427]
              - gridcell "2" [ref=e429]
              - gridcell "g" [ref=e431]
              - gridcell "1.6" [ref=e433]
              - gridcell [ref=e435]
              - gridcell [ref=e436]
              - gridcell [ref=e437]
              - gridcell [ref=e438]
              - gridcell [ref=e439]
              - gridcell [ref=e440]
            - row [ref=e441]:
              - rowheader "11 Move row 11 Insert row after 11 Resize row 11" [ref=e442] [cursor=pointer]:
                - generic [ref=e443]: "11"
                - button "Move row 11"
                - button "Insert row after 11" [ref=e444]: +
                - button "Resize row 11" [ref=e445]
              - gridcell "Olive oil" [ref=e446]
              - gridcell "14" [ref=e448]
              - gridcell "119" [ref=e450]
              - gridcell "0" [ref=e452]
              - gridcell "tbsp" [ref=e454]
              - gridcell "8.5" [ref=e456]
              - gridcell [ref=e458]
              - gridcell [ref=e459]
              - gridcell [ref=e460]
              - gridcell [ref=e461]
              - gridcell [ref=e462]
              - gridcell [ref=e463]
            - row [ref=e464]:
              - rowheader "12 Move row 12 Insert row after 12 Resize row 12" [ref=e465] [cursor=pointer]:
                - generic [ref=e466]: "12"
                - button "Move row 12"
                - button "Insert row after 12" [ref=e467]: +
                - button "Resize row 12" [ref=e468]
              - gridcell "Egg" [ref=e469]
              - gridcell "50" [ref=e471]
              - gridcell "72" [ref=e473]
              - gridcell "6.3" [ref=e475]
              - gridcell "each" [ref=e477]
              - gridcell "1.44" [ref=e479]
              - gridcell [ref=e481]
              - gridcell [ref=e482]
              - gridcell [ref=e483]
              - gridcell [ref=e484]
              - gridcell [ref=e485]
              - gridcell [ref=e486]
            - row [ref=e487]:
              - rowheader "13 Move row 13 Insert row after 13 Resize row 13" [ref=e488] [cursor=pointer]:
                - generic [ref=e489]: "13"
                - button "Move row 13"
                - button "Insert row after 13" [ref=e490]: +
                - button "Resize row 13" [ref=e491]
              - gridcell "Tofu" [ref=e492]
              - gridcell "100" [ref=e494]
              - gridcell "144" [ref=e496]
              - gridcell "17" [ref=e498]
              - gridcell "g" [ref=e500]
              - gridcell "1.44" [ref=e502]
              - gridcell [ref=e504]
              - gridcell [ref=e505]
              - gridcell [ref=e506]
              - gridcell [ref=e507]
              - gridcell [ref=e508]
              - gridcell [ref=e509]
            - row [ref=e510]:
              - rowheader "14 Move row 14 Insert row after 14 Resize row 14" [ref=e511] [cursor=pointer]:
                - generic [ref=e512]: "14"
                - button "Move row 14"
                - button "Insert row after 14" [ref=e513]: +
                - button "Resize row 14" [ref=e514]
              - gridcell "Demo imported ingredients 1" [ref=e515]
              - gridcell [ref=e517]
              - gridcell [ref=e518]
              - gridcell [ref=e519]
              - gridcell [ref=e520]
              - gridcell [ref=e521]
              - gridcell [ref=e522]
              - gridcell [ref=e523]
              - gridcell [ref=e524]
              - gridcell [ref=e525]
              - gridcell [ref=e526]
              - gridcell [ref=e527]
            - row [ref=e528]:
              - rowheader "15 Move row 15 Insert row after 15 Resize row 15" [ref=e529] [cursor=pointer]:
                - generic [ref=e530]: "15"
                - button "Move row 15"
                - button "Insert row after 15" [ref=e531]: +
                - button "Resize row 15" [ref=e532]
              - gridcell "Demo imported ingredients 2" [ref=e533]
              - gridcell [ref=e535]
              - gridcell [ref=e536]
              - gridcell [ref=e537]
              - gridcell [ref=e538]
              - gridcell [ref=e539]
              - gridcell [ref=e540]
              - gridcell [ref=e541]
              - gridcell [ref=e542]
              - gridcell [ref=e543]
              - gridcell [ref=e544]
              - gridcell [ref=e545]
            - row [ref=e546]:
              - rowheader "16 Move row 16 Insert row after 16 Resize row 16" [ref=e547] [cursor=pointer]:
                - generic [ref=e548]: "16"
                - button "Move row 16"
                - button "Insert row after 16" [ref=e549]: +
                - button "Resize row 16" [ref=e550]
              - gridcell "Demo imported ingredients 3" [ref=e551]
              - gridcell [ref=e553]
              - gridcell [ref=e554]
              - gridcell [ref=e555]
              - gridcell [ref=e556]
              - gridcell [ref=e557]
              - gridcell [ref=e558]
              - gridcell [ref=e559]
              - gridcell [ref=e560]
              - gridcell [ref=e561]
              - gridcell [ref=e562]
              - gridcell [ref=e563]
            - row [ref=e564]:
              - rowheader "17 Move row 17 Insert row after 17 Resize row 17" [ref=e565] [cursor=pointer]:
                - generic [ref=e566]: "17"
                - button "Move row 17"
                - button "Insert row after 17" [ref=e567]: +
                - button "Resize row 17" [ref=e568]
              - gridcell [ref=e569]
              - gridcell [ref=e570]
              - gridcell [ref=e571]
              - gridcell [ref=e572]
              - gridcell [ref=e573]
              - gridcell [ref=e574]
              - gridcell [ref=e575]
              - gridcell [ref=e576]
              - gridcell [ref=e577]
              - gridcell [ref=e578]
              - gridcell [ref=e579]
              - gridcell [ref=e580]
            - row [ref=e581]:
              - rowheader "18 Move row 18 Insert row after 18 Resize row 18" [ref=e582] [cursor=pointer]:
                - generic [ref=e583]: "18"
                - button "Move row 18"
                - button "Insert row after 18" [ref=e584]: +
                - button "Resize row 18" [ref=e585]
              - gridcell [ref=e586]
              - gridcell [ref=e587]
              - gridcell [ref=e588]
              - gridcell [ref=e589]
              - gridcell [ref=e590]
              - gridcell [ref=e591]
              - gridcell [ref=e592]
              - gridcell [ref=e593]
              - gridcell [ref=e594]
              - gridcell [ref=e595]
              - gridcell [ref=e596]
              - gridcell [ref=e597]
            - row [ref=e598]:
              - rowheader "19 Move row 19 Insert row after 19 Resize row 19" [ref=e599] [cursor=pointer]:
                - generic [ref=e600]: "19"
                - button "Move row 19"
                - button "Insert row after 19" [ref=e601]: +
                - button "Resize row 19" [ref=e602]
              - gridcell [ref=e603]
              - gridcell [ref=e604]
              - gridcell [ref=e605]
              - gridcell [ref=e606]
              - gridcell [ref=e607]
              - gridcell [ref=e608]
              - gridcell [ref=e609]
              - gridcell [ref=e610]
              - gridcell [ref=e611]
              - gridcell [ref=e612]
              - gridcell [ref=e613]
              - gridcell [ref=e614]
            - row [ref=e615]:
              - rowheader "20 Move row 20 Insert row after 20 Resize row 20" [ref=e616] [cursor=pointer]:
                - generic [ref=e617]: "20"
                - button "Move row 20"
                - button "Insert row after 20" [ref=e618]: +
                - button "Resize row 20" [ref=e619]
              - gridcell [ref=e620]
              - gridcell [ref=e621]
              - gridcell [ref=e622]
              - gridcell [ref=e623]
              - gridcell [ref=e624]
              - gridcell [ref=e625]
              - gridcell [ref=e626]
              - gridcell [ref=e627]
              - gridcell [ref=e628]
              - gridcell [ref=e629]
              - gridcell [ref=e630]
              - gridcell [ref=e631]
            - row [ref=e632]:
              - rowheader "21 Move row 21 Insert row after 21 Resize row 21" [ref=e633] [cursor=pointer]:
                - generic [ref=e634]: "21"
                - button "Move row 21"
                - button "Insert row after 21" [ref=e635]: +
                - button "Resize row 21" [ref=e636]
              - gridcell [ref=e637]
              - gridcell [ref=e638]
              - gridcell [ref=e639]
              - gridcell [ref=e640]
              - gridcell [ref=e641]
              - gridcell [ref=e642]
              - gridcell [ref=e643]
              - gridcell [ref=e644]
              - gridcell [ref=e645]
              - gridcell [ref=e646]
              - gridcell [ref=e647]
              - gridcell [ref=e648]
            - row [ref=e649]:
              - rowheader "22 Move row 22 Insert row after 22 Resize row 22" [ref=e650] [cursor=pointer]:
                - generic [ref=e651]: "22"
                - button "Move row 22"
                - button "Insert row after 22" [ref=e652]: +
                - button "Resize row 22" [ref=e653]
              - gridcell [ref=e654]
              - gridcell [ref=e655]
              - gridcell [ref=e656]
              - gridcell [ref=e657]
              - gridcell [ref=e658]
              - gridcell [ref=e659]
              - gridcell [ref=e660]
              - gridcell [ref=e661]
              - gridcell [ref=e662]
              - gridcell [ref=e663]
              - gridcell [ref=e664]
              - gridcell [ref=e665]
            - row [ref=e666]:
              - rowheader "23 Move row 23 Insert row after 23 Resize row 23" [ref=e667] [cursor=pointer]:
                - generic [ref=e668]: "23"
                - button "Move row 23"
                - button "Insert row after 23" [ref=e669]: +
                - button "Resize row 23" [ref=e670]
              - gridcell [ref=e671]
              - gridcell [ref=e672]
              - gridcell [ref=e673]
              - gridcell [ref=e674]
              - gridcell [ref=e675]
              - gridcell [ref=e676]
              - gridcell [ref=e677]
              - gridcell [ref=e678]
              - gridcell [ref=e679]
              - gridcell [ref=e680]
              - gridcell [ref=e681]
              - gridcell [ref=e682]
            - row [ref=e683]:
              - rowheader "24 Move row 24 Insert row after 24 Resize row 24" [ref=e684] [cursor=pointer]:
                - generic [ref=e685]: "24"
                - button "Move row 24"
                - button "Insert row after 24" [ref=e686]: +
                - button "Resize row 24" [ref=e687]
              - gridcell [ref=e688]
              - gridcell [ref=e689]
              - gridcell [ref=e690]
              - gridcell [ref=e691]
              - gridcell [ref=e692]
              - gridcell [ref=e693]
              - gridcell [ref=e694]
              - gridcell [ref=e695]
              - gridcell [ref=e696]
              - gridcell [ref=e697]
              - gridcell [ref=e698]
              - gridcell [ref=e699]
            - row [aria-hidden]:
              - gridcell
        - generic:
          - generic "Sticky table headers"
      - generic [ref=e700]:
        - generic [ref=e701]:
          - button "1 cells" [ref=e702] [cursor=pointer]
          - generic [ref=e703]: Sheet selection
        - generic [ref=e704]:
          - button "One page" [ref=e705] [cursor=pointer]
          - button "Jump to top" [ref=e710] [cursor=pointer]: Top
          - button "Bottom" [ref=e713] [cursor=pointer]
          - button "Previous rows" [disabled] [ref=e716]
          - spinbutton "Jump to row" [ref=e719]: "1"
          - generic [ref=e720]: / 80
          - button "Next rows" [ref=e721] [cursor=pointer]
    - contentinfo "Workbook sheets" [ref=e724]:
      - generic [ref=e725]:
        - button "Ingredients" [ref=e726] [cursor=pointer]
        - button "Meals" [ref=e727] [cursor=pointer]
        - button "Master" [ref=e728] [cursor=pointer]
        - button "Notebook" [ref=e729] [cursor=pointer]
        - button "Units" [ref=e730] [cursor=pointer]
        - button "Food groups" [ref=e731] [cursor=pointer]
        - button "Add sheet" [ref=e732] [cursor=pointer]
      - button "Sheet settings" [ref=e736] [cursor=pointer]
      - button "Open DD" [ref=e739] [cursor=pointer]
  - dialog "Action not completed" [ref=e743]:
    - generic [ref=e744]:
      - button "Back to hub" [ref=e745] [cursor=pointer]
      - heading "Action not completed" [active] [level=1] [ref=e748]
      - button "Return to app" [ref=e749] [cursor=pointer]
    - main [ref=e752]:
      - generic [ref=e753]:
        - text: PROPOSED EXPERIENCE
        - generic [ref=e754]: Synthetic demo
      - alert [ref=e755]: Another tab changed this workbook. Your edits are still in memory. Download a backup before reloading.
      - paragraph [ref=e756]: No success receipt was recorded. No production data was accessed or changed.
    - button "Return and retry" [ref=e758] [cursor=pointer]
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
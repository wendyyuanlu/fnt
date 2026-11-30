# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: recovery-workspace.spec.ts >> sample preservation failure blocks replacement and retry does not duplicate application
- Location: tests\browser\recovery-workspace.spec.ts:575:50

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "{\"schema\":1,\"id\":\"ee48ff6a-cbb2-4413-a062-5d6743320e3f\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"e5868b5d-4be3-4cc0-8647-a3da0c204472\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"3ea39529-f80a-4ef5-9b7e-548c50a66f72\",\"label\":\"A\",\"width\":145},{\"id\":\"5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\",\"label\":\"B\",\"width\":145},{\"id\":\"82e9736c-eeb5-49cd-885a-91f259dd8dac\",\"label\":\"C\",\"width\":145},{\"id\":\"5212ca45-08ad-48f5-8327-d3b4127891f7\",\"label\":\"D\",\"width\":145},{\"id\":\"f9ad0ec7-8484-4a8c-8457-c47612206b67\",\"label\":\"E\",\"width\":145},{\"id\":\"83f0b1e9-d842-4867-8d7e-f2414df40f8b\",\"label\":\"F\",\"width\":145},{\"id\":\"60683215-979f-482b-b88d-23f4ac8c0bf4\",\"label\":\"G\",\"width\":145},{\"id\":\"1cf8837b-a832-4349-ae15-7000742c2597\",\"label\":\"H\",\"width\":145},{\"id\":\"da595eec-00b8-4af2-8dfa-e610f42e45fd\",\"label\":\"I\",\"width\":145},{\"id\":\"65959c9d-d37e-4976-8654-00520ef60b6c\",\"label\":\"J\",\"width\":145},{\"id\":\"86a4f550-cce9-47c6-9d99-b3ee6ecf6e48\",\"label\":\"K\",\"width\":145},{\"id\":\"77674a97-e2b1-4e1c-b2c6-6d17f5136e2c\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"e6fc1afc-aef3-404b-ba98-eb93a361d125\"},{\"id\":\"f6378696-f187-469a-a35f-945ecd801584\"},{\"id\":\"a323a81b-b542-4edd-b545-5cedc3bc0582\"},{\"id\":\"a839355f-17ef-4a5b-9636-c02aebfca512\"},{\"id\":\"2da5258b-2c1b-4fac-a82f-8f7092551f32\"},{\"id\":\"fbd59313-5a83-44b3-af11-855406186bcf\"},{\"id\":\"2df803d3-4bdb-4233-9d59-846a784781dc\"},{\"id\":\"2b604af3-7984-4ad6-b2a6-95e64ff0acef\"},{\"id\":\"27829ff7-c098-4307-9678-9f08d5d46782\"},{\"id\":\"c18382e7-7935-4132-92f9-90f68d745a63\"},{\"id\":\"70f1474f-7f3f-4ced-9f62-1ca077dc8ddd\"},{\"id\":\"ef7870d4-a146-4f3e-84db-f1e73c21a576\"},{\"id\":\"69ba390a-aefa-45aa-84ca-1ee5e2aafa04\"},{\"id\":\"2060dd31-46b6-45f6-87b3-f16c83c9303c\"},{\"id\":\"17397728-84ed-40b1-a863-a8c3919ee930\"},{\"id\":\"c281e49b-eb8f-4468-97b5-4fb18e2929a8\"},{\"id\":\"c706edb9-1a2b-4507-a482-62a1f8c2b3ab\"},{\"id\":\"48719c99-270a-448c-97ac-2450b16a033f\"},{\"id\":\"bb5ef176-3eda-45aa-8e43-76fa951bb0f4\"},{\"id\":\"0deac7e6-c350-401f-8e72-67e33f03abcc\"},{\"id\":\"c8b15b4c-df3f-4acb-9570-73918278ed1e\"},{\"id\":\"4f74bae5-6450-411f-8cf1-e63d6b3e248b\"},{\"id\":\"3dca11ac-0499-475a-a4f1-d6c0fc8d3381\"},{\"id\":\"f0c7ae64-0c64-4864-93c0-502e163113cd\"},{\"id\":\"3ad6e2cf-3e56-451a-a716-80cd806db2c0\"},{\"id\":\"89a7d035-08ac-453b-b609-c345fc1ede26\"},{\"id\":\"0e9f8086-d895-434c-9bc4-c3ba707dfd11\"},{\"id\":\"63770bcf-33df-4526-862c-d4beb8f5e07a\"},{\"id\":\"9182b8ee-9b84-4807-9c13-dfb6b3691e5e\"},{\"id\":\"553e05c5-238e-4415-8456-f1bcd3c2e4da\"},{\"id\":\"fa696cd8-3625-4330-be8b-51e9c15d4782\"},{\"id\":\"212982b3-ea84-41ef-82fb-4321ff692896\"},{\"id\":\"add420c1-c985-4e35-83ac-17f28c977084\"},{\"id\":\"8ebaad83-52b4-4db5-bef5-e711d63a6f4d\"},{\"id\":\"edc35be8-6e0e-46d5-9bd6-15e740b66581\"},{\"id\":\"7a061c5a-8266-4503-98a3-01c667ff1c85\"},{\"id\":\"5d416bde-faf3-494a-8702-a79ca0c51741\"},{\"id\":\"62b709e0-af05-47be-951f-ccd574f1e32d\"},{\"id\":\"2f7c5d8d-1711-44dc-b5cc-90f342f2a777\"},{\"id\":\"42c09473-4fed-4fd9-b610-dc51ff89b601\"},{\"id\":\"555a396f-b68c-4797-b938-16ca139cb0a0\"},{\"id\":\"20d49f20-2c84-4c10-b582-2fead74d6d36\"},{\"id\":\"8ee68c98-8d10-4301-92a2-9b6054ea981f\"},{\"id\":\"5900a47c-80d7-4b24-b5aa-159ec707270a\"},{\"id\":\"a2e2a7e7-e694-4e81-a29e-fbbe82576f03\"},{\"id\":\"3fad4e35-02f4-4134-9ee6-7f81783a1d37\"},{\"id\":\"3b25bd51-cc24-4296-acac-cea9fd0cb06f\"},{\"id\":\"b643ccf7-7d7e-4849-8c26-90a7a06104c0\"},{\"id\":\"e9adf62a-efee-4936-80a9-eb34c0e0eca1\"},{\"id\":\"07ef63c5-bfb2-4db6-9926-18c3c0be2ee0\"},{\"id\":\"c068b543-b0c9-4f67-a71a-de0ad634717f\"},{\"id\":\"b48afe1c-b2f9-4ea8-9793-18039d715b07\"},{\"id\":\"bfbb3689-fe3f-4075-a37b-414a0cd441bd\"},{\"id\":\"aa2a6053-2416-4278-9a45-1cbf491a52ac\"},{\"id\":\"1a4c98ff-412d-4d28-86b8-8c20344e025f\"},{\"id\":\"fa319b9a-4694-4b7a-9553-ca21c8113549\"},{\"id\":\"22359b71-f5df-48e9-a397-0ac9fd7be52b\"},{\"id\":\"10ced4b7-8b6c-4dee-b4e6-bf2fc3ba4699\"},{\"id\":\"ac6c4eaa-de71-495b-9cda-5288fad2ba2b\"},{\"id\":\"9e9fcd11-613a-4568-a3cc-844aea89e73b\"},{\"id\":\"18f81077-371c-487c-9456-e3055be07a20\"},{\"id\":\"3bc30845-b70c-4a33-899d-dba6fba068a2\"},{\"id\":\"bda659d3-a6b7-4566-aac0-957151028bf8\"},{\"id\":\"92d54824-6002-46e9-aa05-5b9a99578a65\"},{\"id\":\"fdd4ab49-4145-49b2-8381-bb307ecb990e\"},{\"id\":\"49b1209e-38e9-4e80-a291-bf3ce45e62ad\"},{\"id\":\"88dfc66f-61f1-431a-807c-4caa8978d602\"},{\"id\":\"8c1b5536-0722-42e9-8ce1-100edacbfa87\"},{\"id\":\"0932ab73-e648-44f9-8135-111fae6fee84\"},{\"id\":\"7bb173a0-fa6a-4bd3-8c44-4feee1605527\"},{\"id\":\"60113a81-f475-48fc-8300-a7a85a204993\"},{\"id\":\"f912aeaa-6ac3-44c9-a6ff-955e1cdbdcad\"},{\"id\":\"35dd013e-4ad5-4eeb-b306-a2298b20a6e8\"},{\"id\":\"916a5f23-2ff3-4e23-af53-a51b113f3969\"},{\"id\":\"07bca094-f542-46b3-8ae8-5d5b48d36905\"},{\"id\":\"569d819c-858e-4179-8732-aa619175d7c9\"},{\"id\":\"e7646e3d-d323-4c0c-9918-527864bd61ef\"},{\"id\":\"2a230fc0-aa85-4b65-b2aa-7d9b17a09738\"},{\"id\":\"5ca34c9b-70e8-4c0f-8689-4f30d92d44dc\"},{\"id\":\"4ccaf67f-1cfe-488b-8fce-f9c77735d173\"}],\"cells\":{\"e6fc1afc-aef3-404b-ba98-eb93a361d125:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Ingredient\"},\"e6fc1afc-aef3-404b-ba98-eb93a361d125:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":\"Serving (g)\"},\"e6fc1afc-aef3-404b-ba98-eb93a361d125:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":\"Calories (kcal)\"},\"e6fc1afc-aef3-404b-ba98-eb93a361d125:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":\"Protein (g)\"},\"e6fc1afc-aef3-404b-ba98-eb93a361d125:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"Conversion Unit\"},\"e6fc1afc-aef3-404b-ba98-eb93a361d125:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"value\":\"Calories per g\"},\"f6378696-f187-469a-a35f-945ecd801584:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Rolled oats\"},\"f6378696-f187-469a-a35f-945ecd801584:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":40},\"f6378696-f187-469a-a35f-945ecd801584:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":150},\"f6378696-f187-469a-a35f-945ecd801584:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":5},\"f6378696-f187-469a-a35f-945ecd801584:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"cup\"},\"f6378696-f187-469a-a35f-945ecd801584:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"a323a81b-b542-4edd-b545-5cedc3bc0582:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Greek yogurt\"},\"a323a81b-b542-4edd-b545-5cedc3bc0582:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":170},\"a323a81b-b542-4edd-b545-5cedc3bc0582:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":100},\"a323a81b-b542-4edd-b545-5cedc3bc0582:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":17},\"a323a81b-b542-4edd-b545-5cedc3bc0582:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"tub\"},\"a323a81b-b542-4edd-b545-5cedc3bc0582:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"a839355f-17ef-4a5b-9636-c02aebfca512:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Blueberries\"},\"a839355f-17ef-4a5b-9636-c02aebfca512:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":100},\"a839355f-17ef-4a5b-9636-c02aebfca512:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":57},\"a839355f-17ef-4a5b-9636-c02aebfca512:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":0.7},\"a839355f-17ef-4a5b-9636-c02aebfca512:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"g\"},\"a839355f-17ef-4a5b-9636-c02aebfca512:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"2da5258b-2c1b-4fac-a82f-8f7092551f32:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Red lentils\"},\"2da5258b-2c1b-4fac-a82f-8f7092551f32:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":100},\"2da5258b-2c1b-4fac-a82f-8f7092551f32:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":116},\"2da5258b-2c1b-4fac-a82f-8f7092551f32:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":9},\"2da5258b-2c1b-4fac-a82f-8f7092551f32:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"g\"},\"2da5258b-2c1b-4fac-a82f-8f7092551f32:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"fbd59313-5a83-44b3-af11-855406186bcf:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Brown rice\"},\"fbd59313-5a83-44b3-af11-855406186bcf:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":100},\"fbd59313-5a83-44b3-af11-855406186bcf:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":123},\"fbd59313-5a83-44b3-af11-855406186bcf:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":2.7},\"fbd59313-5a83-44b3-af11-855406186bcf:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"g\"},\"fbd59313-5a83-44b3-af11-855406186bcf:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"2df803d3-4bdb-4233-9d59-846a784781dc:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Chickpeas\"},\"2df803d3-4bdb-4233-9d59-846a784781dc:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":100},\"2df803d3-4bdb-4233-9d59-846a784781dc:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":164},\"2df803d3-4bdb-4233-9d59-846a784781dc:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":8.9},\"2df803d3-4bdb-4233-9d59-846a784781dc:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"g\"},\"2df803d3-4bdb-4233-9d59-846a784781dc:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"2b604af3-7984-4ad6-b2a6-95e64ff0acef:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Baby spinach\"},\"2b604af3-7984-4ad6-b2a6-95e64ff0acef:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":30},\"2b604af3-7984-4ad6-b2a6-95e64ff0acef:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":7},\"2b604af3-7984-4ad6-b2a6-95e64ff0acef:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":0.9},\"2b604af3-7984-4ad6-b2a6-95e64ff0acef:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"cup\"},\"2b604af3-7984-4ad6-b2a6-95e64ff0acef:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"27829ff7-c098-4307-9678-9f08d5d46782:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Salmon\"},\"27829ff7-c098-4307-9678-9f08d5d46782:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":100},\"27829ff7-c098-4307-9678-9f08d5d46782:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":208},\"27829ff7-c098-4307-9678-9f08d5d46782:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":20},\"27829ff7-c098-4307-9678-9f08d5d46782:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"g\"},\"27829ff7-c098-4307-9678-9f08d5d46782:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"c18382e7-7935-4132-92f9-90f68d745a63:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Avocado\"},\"c18382e7-7935-4132-92f9-90f68d745a63:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":100},\"c18382e7-7935-4132-92f9-90f68d745a63:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":160},\"c18382e7-7935-4132-92f9-90f68d745a63:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":2},\"c18382e7-7935-4132-92f9-90f68d745a63:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"g\"},\"c18382e7-7935-4132-92f9-90f68d745a63:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"70f1474f-7f3f-4ced-9f62-1ca077dc8ddd:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Olive oil\"},\"70f1474f-7f3f-4ced-9f62-1ca077dc8ddd:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":14},\"70f1474f-7f3f-4ced-9f62-1ca077dc8ddd:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":119},\"70f1474f-7f3f-4ced-9f62-1ca077dc8ddd:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":0},\"70f1474f-7f3f-4ced-9f62-1ca077dc8ddd:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"tbsp\"},\"70f1474f-7f3f-4ced-9f62-1ca077dc8ddd:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"ef7870d4-a146-4f3e-84db-f1e73c21a576:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Egg\"},\"ef7870d4-a146-4f3e-84db-f1e73c21a576:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":50},\"ef7870d4-a146-4f3e-84db-f1e73c21a576:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":72},\"ef7870d4-a146-4f3e-84db-f1e73c21a576:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":6.3},\"ef7870d4-a146-4f3e-84db-f1e73c21a576:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"each\"},\"ef7870d4-a146-4f3e-84db-f1e73c21a576:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"69ba390a-aefa-45aa-84ca-1ee5e2aafa04:3ea39529-f80a-4ef5-9b7e-548c50a66f72\":{\"value\":\"Tofu\"},\"69ba390a-aefa-45aa-84ca-1ee5e2aafa04:5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\":{\"value\":100},\"69ba390a-aefa-45aa-84ca-1ee5e2aafa04:82e9736c-eeb5-49cd-885a-91f259dd8dac\":{\"value\":144},\"69ba390a-aefa-45aa-84ca-1ee5e2aafa04:5212ca45-08ad-48f5-8327-d3b4127891f7\":{\"value\":17},\"69ba390a-aefa-45aa-84ca-1ee5e2aafa04:f9ad0ec7-8484-4a8c-8457-c47612206b67\":{\"value\":\"g\"},\"69ba390a-aefa-45aa-84ca-1ee5e2aafa04:83f0b1e9-d842-4867-8d7e-f2414df40f8b\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"4cd28cbd-89ea-4829-83e7-0796342b4613\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"columns\":[\"59c8c249-f87f-4603-89ef-1de19317e6bf\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"3be5ce32-a802-4d37-ba4d-71574fac97d3\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"b5931c47-856b-4e4f-a1bc-6c36090e4709\",\"label\":\"A\",\"width\":145},{\"id\":\"1dd80cb4-a9ec-485f-923d-1c7aa17e694d\",\"label\":\"B\",\"width\":145},{\"id\":\"a09ddb42-dc4d-4d21-8a92-adefa770a2bd\",\"label\":\"C\",\"width\":145},{\"id\":\"8dd5ab7a-aa15-4498-a798-a42440912ff3\",\"label\":\"D\",\"width\":145},{\"id\":\"9125ce72-c104-49bf-98ab-87fb19e73bff\",\"label\":\"E\",\"width\":145},{\"id\":\"442aba0e-4211-414e-b697-68f98ad5c12a\",\"label\":\"F\",\"width\":145},{\"id\":\"f1047b7a-b3f8-4d5a-8d50-9a33c0a1d2b7\",\"label\":\"G\",\"width\":145},{\"id\":\"64f581a1-ca8d-4921-8f88-1d5d288f6d7f\",\"label\":\"H\",\"width\":145},{\"id\":\"7c3fa812-ccb9-4896-b376-c8102c9c0807\",\"label\":\"I\",\"width\":145},{\"id\":\"5ce9a359-4593-40b5-98f1-7bf85782b490\",\"label\":\"J\",\"width\":145},{\"id\":\"a4c8871e-d0d1-4d25-a985-f9f70d2f0c0c\",\"label\":\"K\",\"width\":145},{\"id\":\"7c04d7e8-98a8-4c0c-ad3d-2c36c224f841\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"d0d1c39c-a54c-405a-a96b-2551bc1bad1b\"},{\"id\":\"fbd276a8-7ea1-478b-9b0b-ce7fe5c88c05\"},{\"id\":\"9cfca372-2941-489b-b58f-6057d40f4a0d\"},{\"id\":\"8fa8b58a-4618-488e-b48d-67e0fef8a859\"},{\"id\":\"87c73094-7b3e-4fc7-93f2-a042a35cc964\"},{\"id\":\"c2c2edeb-37f3-47f4-af2d-e4879df3d90a\"},{\"id\":\"15e0373b-8d6a-4eac-b069-2b6088f16e82\"},{\"id\":\"e4a0ec66-5c9e-440c-b752-75e844fd2f5e\"},{\"id\":\"d0e013fa-3b3f-47ff-96cf-eb562fd1309d\"},{\"id\":\"ca186e5a-29c3-4c94-bae3-9f14831141aa\"},{\"id\":\"0c049c57-0c22-4fbe-90c9-29e998246371\"},{\"id\":\"f44fb576-43a2-46f0-ac57-3f265610f451\"},{\"id\":\"fbebf85f-9b81-4660-ae49-7f0e98c9337b\"},{\"id\":\"e8844edd-2fe7-4fc9-82d8-5b1d8ecd65b2\"},{\"id\":\"0eee9313-77c1-4ff9-9dc7-63f087dedb19\"},{\"id\":\"4146d8b9-09e4-4c7a-a2c4-7d6422a763d9\"},{\"id\":\"9b46ef58-3270-4137-aee6-92f10dfd8a29\"},{\"id\":\"d648c9f8-92cb-477f-b661-83e1a201141b\"},{\"id\":\"029cd7fc-0431-4d57-a9ee-8f837626474e\"},{\"id\":\"0cc9f326-1767-4a6d-8255-c228c3ee48c4\"},{\"id\":\"2bb493dd-b038-4d93-83ec-22ccbb399b41\"},{\"id\":\"cac146be-3d6b-4e39-9885-de59d25a93ef\"},{\"id\":\"b2c6b51d-ea1f-4194-9b34-f247336dcafd\"},{\"id\":\"c7e10f62-0110-4f47-8a86-d44611211d85\"},{\"id\":\"d5276d15-08c9-4ce6-b1d6-5d67d13f1b3b\"},{\"id\":\"9b39fc46-d1a8-40c8-8c87-08bf0c9f0fa0\"},{\"id\":\"0d9a16a0-de5f-497d-859e-2522d3795a38\"},{\"id\":\"3afaa580-4e18-4ba3-864d-1d6fa5836042\"},{\"id\":\"e1df47a6-5074-4626-b8a3-5e7dfee1b858\"},{\"id\":\"b3c3f9ee-f79f-4244-9579-51b59f108339\"},{\"id\":\"39b0b290-f69e-4537-a0e3-cc7c4f294b8b\"},{\"id\":\"6725ec2d-41f2-41a6-98a0-ed3d14fbb38e\"},{\"id\":\"881425bc-9e4e-4e42-9ad6-8a9ab9c1f58b\"},{\"id\":\"a8f10700-d110-4ebe-bf17-3a80ea3f4f9d\"},{\"id\":\"3541c3f0-37c5-4d8c-96f5-bd397744b839\"},{\"id\":\"313ef95d-50f4-401a-8a3d-d6b7dc74fda3\"},{\"id\":\"ffd63da5-599e-4452-aec5-7664ca60e200\"},{\"id\":\"480406ec-7848-42b9-b446-392686c6a2ae\"},{\"id\":\"8fcedd11-36ba-4470-b25c-896daa3d51df\"},{\"id\":\"e1e4d431-6ac6-4757-9e84-4fadc9d6b0d0\"},{\"id\":\"9571fbf8-30e6-464d-989d-67fc16f1f282\"},{\"id\":\"6f93272b-3c17-43d3-906f-e6804bfe4594\"},{\"id\":\"4e2e5de5-ddce-4e06-82cd-732bb2a1056a\"},{\"id\":\"2656472b-57e9-431b-9926-f4ebbb97e6bb\"},{\"id\":\"b0b10e89-27ce-4e16-bb70-3e15f8f95936\"},{\"id\":\"e86af940-ddfc-4158-9d7d-888da787897c\"},{\"id\":\"d4801d7a-5be9-42c5-be64-ed7859e1e31a\"},{\"id\":\"c6caef44-5319-4c67-b40e-5a74da33ebc8\"},{\"id\":\"a372323d-cb27-4c45-be93-976bad538ef3\"},{\"id\":\"47432f1a-be0f-4cd8-82e1-7d7316c0f6a0\"},{\"id\":\"b160f0ef-7e34-4160-8558-d7a27ee9ecdd\"},{\"id\":\"fc274eb7-e93a-4d85-8fe9-7d5ef93e0bca\"},{\"id\":\"c4fa40b0-a911-469f-880e-117523376608\"},{\"id\":\"4ff14d2f-2abe-4563-b630-5587e939fc53\"},{\"id\":\"d46b9de5-470c-487a-92d3-87f77d9e788b\"},{\"id\":\"da2fe084-3e08-45fa-8713-364311be553e\"},{\"id\":\"6032d972-e5d6-41d6-a9a8-b260c568c312\"},{\"id\":\"cfbb0aa4-fa3d-46ad-a884-11279531926c\"},{\"id\":\"6ba53816-aedb-43c8-977c-08ee6b4c9795\"},{\"id\":\"02819dd0-dde0-4809-a16b-957294a8dbf5\"},{\"id\":\"b4fdd6b1-f3d3-41c9-98cc-8f8c9b8ab698\"},{\"id\":\"1b648c9e-3711-4563-ba36-db0299f5d2d2\"},{\"id\":\"e7138f04-4ef8-46a8-9b94-570904e84da8\"},{\"id\":\"9492ccd4-5131-4747-8ad7-dca289e3c886\"},{\"id\":\"96f40f46-e663-424c-8bd3-d6402380c72c\"},{\"id\":\"00b15249-f610-4ec6-a1b0-8ca9151c480b\"},{\"id\":\"54cb431f-a997-4a6b-8094-64303f977107\"},{\"id\":\"2f8d1679-d157-45e7-a756-e2f78e08018c\"},{\"id\":\"c65a9cde-a436-4cbf-ad5e-348520efccd7\"},{\"id\":\"9cbb4e78-da0f-4785-aeaf-e37946516658\"},{\"id\":\"f29f311d-3f79-40f4-ab81-14aa2970a774\"},{\"id\":\"b24355e7-0a68-4ee4-b1c8-c17adf246240\"},{\"id\":\"cdafc50c-f2d3-4070-bea2-51e6ebd73015\"},{\"id\":\"0ff1f12f-0913-4b4c-b3de-312ef50b4591\"},{\"id\":\"f02dfaee-1ca4-45d7-b939-a8eb30603f98\"},{\"id\":\"0c03f98c-571b-47c0-b899-4740cf0160f0\"},{\"id\":\"b5b31649-6f29-4df6-a985-c70d4b24cf72\"},{\"id\":\"82ec9b88-83ba-4325-b172-d7156fa94b31\"},{\"id\":\"4a6bea87-634b-4270-b2f5-dc7862c9b22b\"},{\"id\":\"82ade9c5-21ea-4063-b623-bab70f899619\"},{\"id\":\"f6310cf0-2bdd-4cd4-9a11-4e59c9e07be5\"},{\"id\":\"b3f18b24-5942-4d20-9464-cde777aa593b\"},{\"id\":\"216a04f8-e64c-4068-ab60-b9c53fc4070a\"},{\"id\":\"80508c7f-b2df-47b9-844e-27de82750a09\"},{\"id\":\"537eac52-c9eb-47ce-9cc7-ad744eb51d9c\"},{\"id\":\"d5ce2d38-9b78-4d82-ac62-434b6775e9c4\"},{\"id\":\"f0bfc904-8108-4321-8765-8001104812f8\"},{\"id\":\"6c207422-9408-473f-8eac-a894655a375c\"},{\"id\":\"5efc9f40-9277-4542-94d3-27b0cff073e8\"},{\"id\":\"694253e9-6ccb-4a19-ae5f-17580ac35708\"},{\"id\":\"2f1aaae0-d262-4ad7-af27-524aaea18a91\"},{\"id\":\"c170e65c-bb4d-4136-8f05-3b9d5e0ecc94\"},{\"id\":\"e7853b53-e978-4454-ae4e-25e3714c38d0\"},{\"id\":\"29ae300b-c8e5-4dc0-9226-c1ba018ca543\"},{\"id\":\"b946c12a-ac11-4de4-90fe-3ff5aa1e7b9a\"},{\"id\":\"da987499-3697-4c68-9c00-4ca36bea261b\"},{\"id\":\"fe500bcf-57e6-4a2b-af3c-84f58cc64bb3\"},{\"id\":\"b5939993-4bdc-4126-baef-326e33cd1bcd\"},{\"id\":\"7b5623b5-7624-4650-a4ed-5150e04cead1\"},{\"id\":\"9dfeec3b-8580-4226-af1b-4f54870c0f6b\"}],\"cells\":{\"d0d1c39c-a54c-405a-a96b-2551bc1bad1b:b5931c47-856b-4e4f-a1bc-6c36090e4709\":{\"value\":\"Meal\"},\"d0d1c39c-a54c-405a-a96b-2551bc1bad1b:1dd80cb4-a9ec-485f-923d-1c7aa17e694d\":{\"value\":\"Ingredient\"},\"d0d1c39c-a54c-405a-a96b-2551bc1bad1b:a09ddb42-dc4d-4d21-8a92-adefa770a2bd\":{\"value\":\"Amount (g)\"},\"d0d1c39c-a54c-405a-a96b-2551bc1bad1b:8dd5ab7a-aa15-4498-a798-a42440912ff3\":{\"value\":\"Calories\"},\"d0d1c39c-a54c-405a-a96b-2551bc1bad1b:9125ce72-c104-49bf-98ab-87fb19e73bff\":{\"value\":\"Notes\"},\"fbd276a8-7ea1-478b-9b0b-ce7fe5c88c05:b5931c47-856b-4e4f-a1bc-6c36090e4709\":{\"value\":\"Blueberry breakfast\"},\"fbd276a8-7ea1-478b-9b0b-ce7fe5c88c05:1dd80cb4-a9ec-485f-923d-1c7aa17e694d\":{\"value\":\"Rolled oats\"},\"fbd276a8-7ea1-478b-9b0b-ce7fe5c88c05:a09ddb42-dc4d-4d21-8a92-adefa770a2bd\":{\"value\":60},\"fbd276a8-7ea1-478b-9b0b-ce7fe5c88c05:8dd5ab7a-aa15-4498-a798-a42440912ff3\":{\"value\":225},\"fbd276a8-7ea1-478b-9b0b-ce7fe5c88c05:9125ce72-c104-49bf-98ab-87fb19e73bff\":{\"value\":\"Photo: breakfast-demo.png\"},\"9cfca372-2941-489b-b58f-6057d40f4a0d:b5931c47-856b-4e4f-a1bc-6c36090e4709\":{\"value\":\"Blueberry breakfast\"},\"9cfca372-2941-489b-b58f-6057d40f4a0d:1dd80cb4-a9ec-485f-923d-1c7aa17e694d\":{\"value\":\"Greek yogurt\"},\"9cfca372-2941-489b-b58f-6057d40f4a0d:a09ddb42-dc4d-4d21-8a92-adefa770a2bd\":{\"value\":170},\"9cfca372-2941-489b-b58f-6057d40f4a0d:8dd5ab7a-aa15-4498-a798-a42440912ff3\":{\"value\":100},\"9cfca372-2941-489b-b58f-6057d40f4a0d:9125ce72-c104-49bf-98ab-87fb19e73bff\":{\"value\":\"High-protein breakfast\"},\"8fa8b58a-4618-488e-b48d-67e0fef8a859:b5931c47-856b-4e4f-a1bc-6c36090e4709\":{\"value\":\"Blueberry breakfast\"},\"8fa8b58a-4618-488e-b48d-67e0fef8a859:1dd80cb4-a9ec-485f-923d-1c7aa17e694d\":{\"value\":\"Blueberries\"},\"8fa8b58a-4618-488e-b48d-67e0fef8a859:a09ddb42-dc4d-4d21-8a92-adefa770a2bd\":{\"value\":80},\"8fa8b58a-4618-488e-b48d-67e0fef8a859:8dd5ab7a-aa15-4498-a798-a42440912ff3\":{\"value\":46},\"8fa8b58a-4618-488e-b48d-67e0fef8a859:9125ce72-c104-49bf-98ab-87fb19e73bff\":{\"value\":\"Fresh fruit\"},\"87c73094-7b3e-4fc7-93f2-a042a35cc964:b5931c47-856b-4e4f-a1bc-6c36090e4709\":{\"value\":\"Lentil bowl\"},\"87c73094-7b3e-4fc7-93f2-a042a35cc964:1dd80cb4-a9ec-485f-923d-1c7aa17e694d\":{\"value\":\"Red lentils\"},\"87c73094-7b3e-4fc7-93f2-a042a35cc964:a09ddb42-dc4d-4d21-8a92-adefa770a2bd\":{\"value\":180},\"87c73094-7b3e-4fc7-93f2-a042a35cc964:8dd5ab7a-aa15-4498-a798-a42440912ff3\":{\"value\":209},\"87c73094-7b3e-4fc7-93f2-a042a35cc964:9125ce72-c104-49bf-98ab-87fb19e73bff\":{\"value\":\"Batch cooked\"},\"c2c2edeb-37f3-47f4-af2d-e4879df3d90a:b5931c47-856b-4e4f-a1bc-6c36090e4709\":{\"value\":\"Lentil bowl\"},\"c2c2edeb-37f3-47f4-af2d-e4879df3d90a:1dd80cb4-a9ec-485f-923d-1c7aa17e694d\":{\"value\":\"Baby spinach\"},\"c2c2edeb-37f3-47f4-af2d-e4879df3d90a:a09ddb42-dc4d-4d21-8a92-adefa770a2bd\":{\"value\":30},\"c2c2edeb-37f3-47f4-af2d-e4879df3d90a:8dd5ab7a-aa15-4498-a798-a42440912ff3\":{\"value\":7},\"c2c2edeb-37f3-47f4-af2d-e4879df3d90a:9125ce72-c104-49bf-98ab-87fb19e73bff\":{\"value\":\"Add after cooking\"},\"15e0373b-8d6a-4eac-b069-2b6088f16e82:b5931c47-856b-4e4f-a1bc-6c36090e4709\":{\"value\":\"Salmon rice bowl\"},\"15e0373b-8d6a-4eac-b069-2b6088f16e82:1dd80cb4-a9ec-485f-923d-1c7aa17e694d\":{\"value\":\"Salmon\"},\"15e0373b-8d6a-4eac-b069-2b6088f16e82:a09ddb42-dc4d-4d21-8a92-adefa770a2bd\":{\"value\":150},\"15e0373b-8d6a-4eac-b069-2b6088f16e82:8dd5ab7a-aa15-4498-a798-a42440912ff3\":{\"value\":312},\"15e0373b-8d6a-4eac-b069-2b6088f16e82:9125ce72-c104-49bf-98ab-87fb19e73bff\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"7f521e8f-9f8f-4139-a2b0-12f0af116709\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"84227fba-f219-4185-a494-bb439970167f\",\"label\":\"A\",\"width\":145},{\"id\":\"8b276bf1-0d75-4ef2-b676-e546b8911494\",\"label\":\"B\",\"width\":145},{\"id\":\"6bc0e9e2-c31b-4576-80e6-eb5dcd04c17b\",\"label\":\"C\",\"width\":145},{\"id\":\"abaffb90-f6fa-4da7-83b4-86e57d4e3b6d\",\"label\":\"D\",\"width\":145},{\"id\":\"a077da04-b4b2-4325-98a1-974b0f9df8c4\",\"label\":\"E\",\"width\":145},{\"id\":\"009fc3b9-049b-4959-b2ba-a3ac4c33eba0\",\"label\":\"F\",\"width\":145},{\"id\":\"5d18d94c-c636-430e-bd13-c9713590006e\",\"label\":\"G\",\"width\":145},{\"id\":\"1111d088-9d63-4944-a978-357d1a324171\",\"label\":\"H\",\"width\":145},{\"id\":\"1a256ae8-fef8-4478-8bdc-0bee1fc66440\",\"label\":\"I\",\"width\":145},{\"id\":\"ead97d16-c778-49e2-823e-15a4e0c4dbfc\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"325fe790-eb5e-4e73-bdc4-ae51719dfae5\"},{\"id\":\"eb0ccb54-5ea9-4c43-ad07-3ef237f88df3\"},{\"id\":\"2fe8db7c-c55b-4656-b0d1-e9728b6a33b0\"},{\"id\":\"b2850dc7-6a2b-49f0-bec7-2b4cf7d3aae3\"},{\"id\":\"718e866b-0ca9-43ab-9a8e-f7b20f0d29f5\"},{\"id\":\"2a004c16-0fbd-4d23-8e6e-e6f1f4ffb2bd\"},{\"id\":\"44784188-3161-4c55-8612-c526ded193ae\"},{\"id\":\"e91fcd72-c3ae-4025-9e72-04de02691539\"},{\"id\":\"dccd5daf-ac41-4ce7-87f6-c0c27a154d82\"},{\"id\":\"9cf886e3-5f6a-43db-b1f8-ec69638b3185\"},{\"id\":\"673c5ea5-4d3b-4e6d-ad55-95482adf524e\"},{\"id\":\"fb835b4a-7a55-44f3-a37b-0506e64cb823\"},{\"id\":\"91c9fb86-1dd4-4ad5-a437-cef8199591bc\"},{\"id\":\"8cee9eaf-936e-42fa-80dd-707ad266a3b5\"},{\"id\":\"de1181e3-c0f4-48da-b6a5-cbc5b52a53b4\"},{\"id\":\"e8de5189-cefc-45c4-9b3a-846d4e7d6e84\"},{\"id\":\"49a59110-77a2-4ecc-9760-e6dd96ac36cb\"},{\"id\":\"eee64d8f-fe63-4410-9daa-bcc88bdcf1ad\"},{\"id\":\"3302c686-edef-4482-b9a2-1a56a11cba77\"},{\"id\":\"42950e9b-9a88-431b-872b-e394d0dd4efa\"},{\"id\":\"bde01cfb-62d7-4dd4-842a-69b156464a2b\"},{\"id\":\"c91867ca-c7d2-4371-b05f-c1cbcaa147be\"},{\"id\":\"d8e14552-e8ca-4c29-9c53-d0a0636c6d14\"},{\"id\":\"5583a3f1-82f3-474d-9094-15f41659ae68\"},{\"id\":\"b4442e50-d42a-4d2e-a537-2235f8954e02\"},{\"id\":\"845c4b78-465a-449e-be7f-23c56ae7b3fc\"},{\"id\":\"926f523c-d7a4-472e-a6a5-dc0b02b1fd0f\"},{\"id\":\"598fd5dc-24c3-4a80-b54e-2b4d913dbec4\"},{\"id\":\"1cab4a6c-35d9-43ae-8d99-a837444faeb3\"},{\"id\":\"29483a63-f28c-4898-9d78-7814e6641df8\"},{\"id\":\"8731f67e-bfc0-457b-9e72-f5a689a9c8c9\"},{\"id\":\"a5f155b2-61d7-4b59-844c-c314711e95c2\"},{\"id\":\"f1f2f604-a5e8-4f0f-8d98-aba69a127b1a\"},{\"id\":\"613027ab-18bd-4ea4-99cb-e7e52ffeb67a\"},{\"id\":\"a3d22788-a909-42a3-aac9-b32ec38975b9\"},{\"id\":\"f1cd0e7e-03d8-4c32-b1b6-15ef1df3577b\"},{\"id\":\"3159e6ac-411f-4d86-8c7a-5e68d997163f\"},{\"id\":\"d75b2b9c-3775-4c01-9fc0-bd930955e1fc\"},{\"id\":\"4dceaafc-39a6-4934-96eb-d6b10d85952e\"},{\"id\":\"12ba4e72-e6b9-4025-b573-a100510aae89\"},{\"id\":\"33dba881-ed97-4c69-9860-3952538b376c\"},{\"id\":\"48bd2acd-f806-4754-ba09-c7d2e70325da\"},{\"id\":\"4d54520d-851b-432f-a269-ceaa2ebdebfe\"},{\"id\":\"0c3ce83e-9825-4785-9efc-be04c9611159\"},{\"id\":\"0604b125-9556-4bb4-85f5-8441b5235c54\"},{\"id\":\"0c84d368-fd13-469f-95e3-42970988fb3f\"},{\"id\":\"122f4818-a5c8-47da-81d0-3f22dca29ff9\"},{\"id\":\"d2e5c39b-5580-4770-9f2e-b22f89497c4e\"},{\"id\":\"4bb6a370-01cc-4849-9151-a77f8344b27e\"},{\"id\":\"97accb96-c017-4e5c-82b0-5bc2f6194a0d\"},{\"id\":\"16e5222a-0cad-479a-951b-f514958130ff\"},{\"id\":\"3f5460ef-0ee8-485c-9055-43ccc9518e6e\"},{\"id\":\"0e8f2f59-9ee5-496c-b6e6-170cf797c92c\"},{\"id\":\"04bd95a2-e0ab-416b-b386-18940b1379ee\"},{\"id\":\"11792cf5-fa56-44cb-9847-5822ede64c27\"},{\"id\":\"6af96d02-e4a8-417b-ae80-d53d12a82dcb\"},{\"id\":\"8390d3c7-d0b9-47cf-9b74-f86a0849c723\"},{\"id\":\"b4958470-0307-4a3a-bf09-c72438bc6aaa\"},{\"id\":\"51a9e452-7365-4b12-9a08-ad43586cf816\"},{\"id\":\"c6e2e77c-b6f4-409c-bc38-9e03d1778971\"},{\"id\":\"0d6afa4a-ad47-43dd-8be7-f69e41108a06\"},{\"id\":\"598febed-d1b8-4a3e-82e6-48fe01dcd170\"},{\"id\":\"bbaa4b2d-9a63-427d-98bf-b7863325338c\"},{\"id\":\"245cc8ea-10fc-4c8b-8d41-4b539b057351\"},{\"id\":\"72352bee-70e6-40f6-bc0c-c1f896d60ab0\"},{\"id\":\"d7a420a2-6d8f-46b8-93d7-8cb14ae53c2d\"},{\"id\":\"67ec1358-9dbf-4a70-987f-6cb67bdec804\"},{\"id\":\"71e4bc72-e1fd-4352-a398-1d746c459ca0\"},{\"id\":\"462e1f56-98c8-47f6-828b-54691046bae3\"},{\"id\":\"e9dc4e49-ffb9-4462-866d-2c36bc2c7b8e\"},{\"id\":\"53e88696-2808-4a26-bd4f-cc5e01996832\"},{\"id\":\"a7da72f6-88dd-423f-88c4-30e32c6bc181\"},{\"id\":\"e00e3dc5-2451-4678-b257-e69d385afb38\"},{\"id\":\"c7027b4e-1644-4d27-a962-834349339c1b\"},{\"id\":\"2fce48a6-cbe4-4d18-bd1a-1e06e82b212a\"},{\"id\":\"8b2f4e0d-4377-4d56-a79f-99fde5d3aa1d\"},{\"id\":\"4230131e-bfe7-4bf3-b682-a82cc67b557d\"},{\"id\":\"e06c94bb-7414-4073-8f43-8102206869e4\"},{\"id\":\"4abf8859-20a0-4fd6-9861-99b7a3276e07\"},{\"id\":\"83915bbb-514f-41a2-9fc6-fa4717d35c5b\"}],\"cells\":{\"325fe790-eb5e-4e73-bdc4-ae51719dfae5:84227fba-f219-4185-a494-bb439970167f\":{\"value\":\"Date\"},\"325fe790-eb5e-4e73-bdc4-ae51719dfae5:8b276bf1-0d75-4ef2-b676-e546b8911494\":{\"value\":\"Food\"},\"325fe790-eb5e-4e73-bdc4-ae51719dfae5:6bc0e9e2-c31b-4576-80e6-eb5dcd04c17b\":{\"value\":\"Amount (g)\"},\"325fe790-eb5e-4e73-bdc4-ae51719dfae5:abaffb90-f6fa-4da7-83b4-86e57d4e3b6d\":{\"value\":\"Calories\"},\"325fe790-eb5e-4e73-bdc4-ae51719dfae5:a077da04-b4b2-4325-98a1-974b0f9df8c4\":{\"value\":\"Protein (g)\"},\"325fe790-eb5e-4e73-bdc4-ae51719dfae5:009fc3b9-049b-4959-b2ba-a3ac4c33eba0\":{\"value\":\"Notes\"},\"eb0ccb54-5ea9-4c43-ad07-3ef237f88df3:84227fba-f219-4185-a494-bb439970167f\":{\"value\":\"2026-11-28\"},\"eb0ccb54-5ea9-4c43-ad07-3ef237f88df3:8b276bf1-0d75-4ef2-b676-e546b8911494\":{\"value\":\"Blueberry breakfast\"},\"eb0ccb54-5ea9-4c43-ad07-3ef237f88df3:6bc0e9e2-c31b-4576-80e6-eb5dcd04c17b\":{\"value\":310},\"eb0ccb54-5ea9-4c43-ad07-3ef237f88df3:abaffb90-f6fa-4da7-83b4-86e57d4e3b6d\":{\"value\":371},\"eb0ccb54-5ea9-4c43-ad07-3ef237f88df3:a077da04-b4b2-4325-98a1-974b0f9df8c4\":{\"value\":23},\"eb0ccb54-5ea9-4c43-ad07-3ef237f88df3:009fc3b9-049b-4959-b2ba-a3ac4c33eba0\":{\"value\":\"Breakfast\"},\"2fe8db7c-c55b-4656-b0d1-e9728b6a33b0:84227fba-f219-4185-a494-bb439970167f\":{\"value\":\"2026-11-28\"},\"2fe8db7c-c55b-4656-b0d1-e9728b6a33b0:8b276bf1-0d75-4ef2-b676-e546b8911494\":{\"value\":\"Lentil bowl\"},\"2fe8db7c-c55b-4656-b0d1-e9728b6a33b0:6bc0e9e2-c31b-4576-80e6-eb5dcd04c17b\":{\"value\":210},\"2fe8db7c-c55b-4656-b0d1-e9728b6a33b0:abaffb90-f6fa-4da7-83b4-86e57d4e3b6d\":{\"value\":216},\"2fe8db7c-c55b-4656-b0d1-e9728b6a33b0:a077da04-b4b2-4325-98a1-974b0f9df8c4\":{\"value\":17},\"2fe8db7c-c55b-4656-b0d1-e9728b6a33b0:009fc3b9-049b-4959-b2ba-a3ac4c33eba0\":{\"value\":\"Lunch\"},\"b2850dc7-6a2b-49f0-bec7-2b4cf7d3aae3:84227fba-f219-4185-a494-bb439970167f\":{\"value\":\"2026-11-27\"},\"b2850dc7-6a2b-49f0-bec7-2b4cf7d3aae3:8b276bf1-0d75-4ef2-b676-e546b8911494\":{\"value\":\"Salmon rice bowl\"},\"b2850dc7-6a2b-49f0-bec7-2b4cf7d3aae3:6bc0e9e2-c31b-4576-80e6-eb5dcd04c17b\":{\"value\":350},\"b2850dc7-6a2b-49f0-bec7-2b4cf7d3aae3:abaffb90-f6fa-4da7-83b4-86e57d4e3b6d\":{\"value\":558},\"b2850dc7-6a2b-49f0-bec7-2b4cf7d3aae3:a077da04-b4b2-4325-98a1-974b0f9df8c4\":{\"value\":35},\"b2850dc7-6a2b-49f0-bec7-2b4cf7d3aae3:009fc3b9-049b-4959-b2ba-a3ac4c33eba0\":{\"value\":\"Dinner\"},\"718e866b-0ca9-43ab-9a8e-f7b20f0d29f5:84227fba-f219-4185-a494-bb439970167f\":{\"value\":\"2026-11-27\"},\"718e866b-0ca9-43ab-9a8e-f7b20f0d29f5:8b276bf1-0d75-4ef2-b676-e546b8911494\":{\"value\":\"Greek yogurt\"},\"718e866b-0ca9-43ab-9a8e-f7b20f0d29f5:6bc0e9e2-c31b-4576-80e6-eb5dcd04c17b\":{\"value\":170},\"718e866b-0ca9-43ab-9a8e-f7b20f0d29f5:abaffb90-f6fa-4da7-83b4-86e57d4e3b6d\":{\"value\":100},\"718e866b-0ca9-43ab-9a8e-f7b20f0d29f5:a077da04-b4b2-4325-98a1-974b0f9df8c4\":{\"value\":17},\"718e866b-0ca9-43ab-9a8e-f7b20f0d29f5:009fc3b9-049b-4959-b2ba-a3ac4c33eba0\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"86d10b01-372f-4286-aa49-ac6877be1df9\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"d643314f-9b0e-4c40-9c38-eaa1c6aa692d\",\"label\":\"A\",\"width\":145},{\"id\":\"6544a92f-25ea-4f8e-a245-45c7a210a929\",\"label\":\"B\",\"width\":145},{\"id\":\"f427ae89-f4b5-4d9c-a30e-7dd324652953\",\"label\":\"C\",\"width\":145},{\"id\":\"20a723e2-eec5-40ec-bf4e-1f6ceae1406c\",\"label\":\"D\",\"width\":145},{\"id\":\"02a594d0-27fc-4093-ba04-fc4689cb1730\",\"label\":\"E\",\"width\":145},{\"id\":\"a973cc90-90ce-4bf5-9f08-407954b980fc\",\"label\":\"F\",\"width\":145},{\"id\":\"ec2e53ff-2cf2-4aa2-a2e1-75746e69a3b7\",\"label\":\"G\",\"width\":145},{\"id\":\"933e3a0f-e018-4b0e-881d-f656f188015c\",\"label\":\"H\",\"width\":145},{\"id\":\"7321d556-e036-4ef6-b5d4-188f522cf652\",\"label\":\"I\",\"width\":145},{\"id\":\"6c25b665-4c4b-4795-8e83-5763c6b5527a\",\"label\":\"J\",\"width\":145},{\"id\":\"5622971a-4575-4e80-ade5-4d7063b6b80a\",\"label\":\"K\",\"width\":145},{\"id\":\"41421ffb-925a-41f4-8261-dadb44066a3f\",\"label\":\"L\",\"width\":145},{\"id\":\"8e3f03e8-17ee-4363-baa1-982a3506e2ed\",\"label\":\"M\",\"width\":145},{\"id\":\"5c3d2e61-954f-4509-b390-a8564ad2db0d\",\"label\":\"N\",\"width\":145},{\"id\":\"bb8b4831-2af3-41f5-8f22-ba1d00704f7d\",\"label\":\"O\",\"width\":145},{\"id\":\"cfcfd343-7a57-40d6-a6e8-844d836fa161\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"33df9cd6-cdcf-4152-a1a0-47e07fac69d9\"},{\"id\":\"7176fa00-7fd7-420c-acb2-3f2dc7d70a94\"},{\"id\":\"33cbe1cc-d87c-412d-8008-063f927a3e7d\"},{\"id\":\"e8edfbc0-4def-4de1-bff1-42a4c75690f8\"},{\"id\":\"52440193-ce43-46c4-86fb-4887677df4db\"},{\"id\":\"daa9cf4f-ce07-4d11-89bf-ac6139474b9d\"},{\"id\":\"b3a21cf6-a895-494a-bc9a-f40aaaf63c70\"},{\"id\":\"16ae4680-b82b-4f46-ad3f-fb2dbdcf4661\"},{\"id\":\"51027a8f-cc54-4ff9-ad10-651e511ec8c7\"},{\"id\":\"e7d90e5e-6f40-4aec-8637-7480a06435c4\"},{\"id\":\"2f8b9055-cd0c-4bec-a9f7-3ac39ce3ff93\"},{\"id\":\"cd7396c2-bbea-4cd6-9b9e-356e53cb3e37\"},{\"id\":\"83c10f50-076c-4830-81e5-0d4a98585f2a\"},{\"id\":\"5fd2781f-a5aa-43fa-8ecc-1cb805adf178\"},{\"id\":\"2206b110-59e0-4521-b928-6d34e4dc4796\"},{\"id\":\"7766cff0-d805-4234-a7bf-d797394d0a7b\"},{\"id\":\"dcb70e63-c844-4562-ba87-af096bd11709\"},{\"id\":\"6f61fa6f-a8f0-43e9-8a5b-80c2a3ebc582\"},{\"id\":\"c89ab020-0d84-4074-97fc-6c84be6c2caa\"},{\"id\":\"3e48ad62-dc43-4e43-875c-3248004a1f48\"},{\"id\":\"e5d836fd-0b6c-47bc-8084-fba1ee8dc6b8\"},{\"id\":\"4aae3d7c-89ed-47bb-a1de-6be727431cf4\"},{\"id\":\"22393acf-6010-47bb-a2c7-e6aa7567088d\"},{\"id\":\"7c80721c-35c4-406e-a8d7-4f61947033cb\"},{\"id\":\"055ecca7-52ac-482c-acff-3db2ec3cba7f\"},{\"id\":\"576fcf86-0fe7-4066-97a2-03e8ff3bd203\"},{\"id\":\"8da20c17-fd27-4f91-9086-444be6b6a194\"},{\"id\":\"6f53b05e-b32e-4812-845e-f61af98ea3c2\"},{\"id\":\"2e3cc54d-675e-487a-ae26-5ea630cb2b05\"},{\"id\":\"2a3e2eca-1341-4379-a555-98abf2203cda\"},{\"id\":\"0abfa760-8ebd-493b-86b7-9b9428ce645f\"},{\"id\":\"c3773ae2-9ed5-4034-bb6a-536856ed318c\"},{\"id\":\"307a4ae9-db23-4b29-b4d7-ef917e6d63a8\"},{\"id\":\"69a7d9f2-2c16-4ca6-bc50-6b5d87e4f663\"},{\"id\":\"c7266291-8950-443b-9ea1-50565d8826b0\"},{\"id\":\"6e22cdea-5598-46ba-9ea1-489801dfe038\"},{\"id\":\"4d71a120-f025-451c-a72d-ab8acfbc7625\"},{\"id\":\"f094127a-d6a8-4c59-938a-c467fa080cc0\"},{\"id\":\"16ce496c-1270-4699-874f-3082eb94129c\"},{\"id\":\"912a4bab-7146-45d3-b2e8-a2db741b5010\"},{\"id\":\"912e3e2e-8e32-431e-82ca-7ba1ecea9512\"},{\"id\":\"c41cad6a-5e01-4d73-a411-04e29da0d9c6\"},{\"id\":\"52ed0fd2-da82-4ea9-8120-d556bb8777b3\"},{\"id\":\"e00229a1-b2e1-41d2-915d-16df9a35fef5\"},{\"id\":\"6154aefc-df46-4060-ac6f-1718246ecb27\"},{\"id\":\"2e9aacf1-db8b-4baf-8b12-d88139b25d62\"},{\"id\":\"69d845fa-97a7-4467-8617-58cfed507508\"},{\"id\":\"9d6ed380-de31-41a7-89cb-96f73e2ff134\"},{\"id\":\"9556f6a9-bf63-46d3-8a3c-d9e54b211dfa\"},{\"id\":\"4b4a29e7-0383-4208-b215-d4dcefcb9e77\"},{\"id\":\"90e9308b-bcec-46b0-bcb9-51611a223e95\"},{\"id\":\"340e3343-f9ea-4789-9652-cb1da4a261b9\"},{\"id\":\"5aa4a8c0-4c00-4e34-b47f-39a6d4344729\"},{\"id\":\"bc5b28c2-55a7-4986-b699-6beef9ae303b\"},{\"id\":\"f6e8cb94-f249-41e0-9dd5-2e14a2c00432\"},{\"id\":\"cdc00e67-b646-4599-b742-14d392e57aea\"},{\"id\":\"a4c67e86-f776-497c-b424-413f720c80a7\"},{\"id\":\"89a9e85d-9bd4-4e04-b7af-45eb85cafbf5\"},{\"id\":\"3f88057a-084e-474f-81d6-69c95c3819f8\"},{\"id\":\"7bdd5508-bcce-4b10-88eb-7fc1e23e9aa0\"},{\"id\":\"ef2fe955-5fdf-4149-805d-330735feb80e\"},{\"id\":\"fe1824b8-021f-4235-b006-099e1a28fbf2\"},{\"id\":\"1016a0fb-8d4d-4da9-84a8-54dd8a8e90a9\"},{\"id\":\"20430f24-c03e-4b7b-82be-f50651c748c8\"},{\"id\":\"906e6e50-dca5-45a0-b483-df544095385a\"},{\"id\":\"87a67397-9bb2-4f87-b140-4162871a92bd\"},{\"id\":\"7f1b0dd3-1fdc-4069-9c1e-34f1f59d83d3\"},{\"id\":\"f4202d04-73ff-4718-bff2-2fbc511727c5\"},{\"id\":\"1142815c-e1ca-4231-b3ff-4e49a1ed3ec2\"},{\"id\":\"3e828b3e-4fa4-4c5c-8163-efe43c508db4\"},{\"id\":\"f6815c41-ee9a-4615-83fe-59a393766720\"},{\"id\":\"bf156126-ed09-43c4-b44f-c5ed286526ad\"},{\"id\":\"f5786a3d-1642-48c2-aefe-23407d9959c2\"},{\"id\":\"3b7d93a2-bec3-43d8-b4d1-a0fca9629ade\"},{\"id\":\"67242ecc-b258-4d50-a399-bf3194bfb6ce\"},{\"id\":\"c31c007e-2ada-44e0-b73b-dc9032f3a31b\"},{\"id\":\"a16dd7ef-9484-4de7-b7ef-c46e97382812\"},{\"id\":\"e455e996-c228-484c-9ffe-582ac1e71b01\"},{\"id\":\"e2c75a89-41b9-49b3-b72e-12e6bf375808\"},{\"id\":\"4f30b0dd-fa2f-4366-abd8-1bd6f8e6e500\"},{\"id\":\"fff4e6bf-29fc-4a69-bd35-95566bb7fc44\"},{\"id\":\"677b77a5-f93f-4fbe-aae1-827c7347300f\"},{\"id\":\"3b30d83a-bf3f-4e7f-8dcd-21353b75fadb\"},{\"id\":\"04db696e-276d-41d1-94f2-52e40b4bba8c\"},{\"id\":\"527b3955-64bc-4083-942f-23146e05ea0f\"},{\"id\":\"48a6fbe8-3f8e-418c-a183-3b3b5c839d00\"},{\"id\":\"91e73641-5c99-4499-99d5-f60e57556054\"},{\"id\":\"16a6c462-3ec2-4403-9eb8-e1fa2b8b2eab\"},{\"id\":\"22260587-fb31-46d8-8a50-8398f12e87b3\"},{\"id\":\"f1c1ea52-64fe-4d13-a95d-f8e38da44a26\"},{\"id\":\"d07ef6a1-8e52-4bf5-8758-89d7e4710b27\"},{\"id\":\"0911b8b0-a06e-4d71-abbe-ac6491d892c1\"},{\"id\":\"c0bbb1a4-d07b-4097-9924-ef442c56cfdf\"},{\"id\":\"e6916e10-7482-4cce-9425-fb5daaa15119\"},{\"id\":\"10464fae-c3de-4248-a0d6-416f717be14b\"},{\"id\":\"b1017893-cc15-4c50-9170-68b4017b3926\"},{\"id\":\"41d1c9c3-abcb-413a-bc52-4e27f6b5e1d8\"},{\"id\":\"2e73069b-bacb-4630-9f95-575962931efb\"},{\"id\":\"78137b87-a31d-4059-a4e6-65b63b0618c0\"},{\"id\":\"f356c3f1-83e5-424b-a815-d12787d2199b\"}],\"cells\":{\"33df9cd6-cdcf-4152-a1a0-47e07fac69d9:d643314f-9b0e-4c40-9c38-eaa1c6aa692d\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"33cbe1cc-d87c-412d-8008-063f927a3e7d:d643314f-9b0e-4c40-9c38-eaa1c6aa692d\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"52440193-ce43-46c4-86fb-4887677df4db:d643314f-9b0e-4c40-9c38-eaa1c6aa692d\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"8e92cd88-4862-46b7-9b46-98296807f578\",\"columns\":[\"d6efb6d0-c06a-4ae2-ad18-b1f55050c678\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"ae5b7260-d64f-4314-9c49-b5be14a3ac6a\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"1aecf4be-34bf-4701-9c17-db2c6c7b2418\",\"label\":\"A\",\"width\":145},{\"id\":\"01126c26-21f3-4355-a9ec-9cdabbf19c3a\",\"label\":\"B\",\"width\":145},{\"id\":\"262728e0-22ec-40ba-a8fc-c91bfbd919c5\",\"label\":\"C\",\"width\":145},{\"id\":\"cc0dd720-3968-4374-930e-db556565f5fe\",\"label\":\"D\",\"width\":145},{\"id\":\"d95f4bd8-6347-4de6-b851-db682fce18f1\",\"label\":\"E\",\"width\":145},{\"id\":\"9f27a82e-c139-421b-b47c-0f8e738b8a4e\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"35990c66-83eb-4668-94b3-4a9199d7ff68\"},{\"id\":\"e19a45bc-973e-43c5-a5e8-6d8a17d05e4f\"},{\"id\":\"e577a223-0dec-495e-9e0c-2e0f3abf5fe3\"},{\"id\":\"c217a064-09f0-4b55-a45f-a7892c306076\"},{\"id\":\"8aa3d111-7975-454e-8138-8dca521f0bb3\"},{\"id\":\"5f5532e4-8bb1-416c-9d5e-86079701d08c\"},{\"id\":\"429b3796-a23f-4714-8d29-d89cd5d9b0d9\"},{\"id\":\"5157b535-c639-47d8-a08b-4f29ee0a8efc\"},{\"id\":\"284d51e4-f511-4012-bc62-0e6e7b425bb6\"},{\"id\":\"2c974ec3-6d09-40a3-ab71-a3b0a13eb432\"},{\"id\":\"d93da99e-377c-4346-9f44-30dea0d86fad\"},{\"id\":\"cefc4f6b-a9e1-4599-87b9-51df3b3027c3\"},{\"id\":\"93131323-2401-4979-a1bb-a5862e9672aa\"},{\"id\":\"5b4ecb05-4fec-4e9c-9d5c-a758fa809e6f\"},{\"id\":\"c4a29d6b-a4e2-4a04-a3cf-68f195a93f97\"},{\"id\":\"fba40c8c-111c-4cdf-843b-70779fbfee14\"},{\"id\":\"626d5213-23f4-4f60-af99-9d631326a3f2\"},{\"id\":\"43993bcc-4b73-4936-ac92-79ee6a9ae974\"},{\"id\":\"aa8b1b72-feec-4121-ada8-431400dfdc80\"},{\"id\":\"36c18138-3ab8-492a-8819-24b1c68c1408\"}],\"cells\":{\"35990c66-83eb-4668-94b3-4a9199d7ff68:1aecf4be-34bf-4701-9c17-db2c6c7b2418\":{\"value\":\"Unit\"},\"35990c66-83eb-4668-94b3-4a9199d7ff68:01126c26-21f3-4355-a9ec-9cdabbf19c3a\":{\"value\":\"Grams\"},\"e19a45bc-973e-43c5-a5e8-6d8a17d05e4f:1aecf4be-34bf-4701-9c17-db2c6c7b2418\":{\"value\":\"g\"},\"e19a45bc-973e-43c5-a5e8-6d8a17d05e4f:01126c26-21f3-4355-a9ec-9cdabbf19c3a\":{\"value\":1},\"e577a223-0dec-495e-9e0c-2e0f3abf5fe3:1aecf4be-34bf-4701-9c17-db2c6c7b2418\":{\"value\":\"tbsp\"},\"e577a223-0dec-495e-9e0c-2e0f3abf5fe3:01126c26-21f3-4355-a9ec-9cdabbf19c3a\":{\"value\":14},\"c217a064-09f0-4b55-a45f-a7892c306076:1aecf4be-34bf-4701-9c17-db2c6c7b2418\":{\"value\":\"cup\"},\"c217a064-09f0-4b55-a45f-a7892c306076:01126c26-21f3-4355-a9ec-9cdabbf19c3a\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"a6dce900-5a94-4b2d-ad09-8eccd8eca164\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"9b5d1b40-97d9-4098-b7f3-a3825d1620b6\",\"label\":\"A\",\"width\":145},{\"id\":\"157c70f6-6e9d-4519-889d-00437d72f63d\",\"label\":\"B\",\"width\":145},{\"id\":\"77e92701-5d98-45bd-aecd-9c37cdfd6548\",\"label\":\"C\",\"width\":145},{\"id\":\"1369dfa2-475c-4498-9f9c-7136ffc932d0\",\"label\":\"D\",\"width\":145},{\"id\":\"4b28470c-37e6-44e9-b507-441d501a30b1\",\"label\":\"E\",\"width\":145},{\"id\":\"b43ea963-a789-441d-8381-718a609e99bc\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"95a9b718-cb50-414a-89b1-efafc27fd7c0\"},{\"id\":\"7f37a02e-c2e9-4a11-bc7e-24b99c808155\"},{\"id\":\"88350651-2aca-4ce3-9664-c1a9df59e4a9\"},{\"id\":\"5f1797c1-c846-4347-8eab-814a692ae037\"},{\"id\":\"04af3903-2f33-4b97-b8a6-a510d6dd10c3\"},{\"id\":\"402cfb46-8218-415e-8dd0-b79eccd6ea79\"},{\"id\":\"5c8cd357-10c8-479b-8632-ee7217677096\"},{\"id\":\"cbddb661-b3d2-4bbd-a6c6-463d56c81a12\"},{\"id\":\"a15c2810-7f56-4eb6-8900-ea61ec74d868\"},{\"id\":\"e89b0a62-a121-4e6e-80e6-9acba0c75413\"},{\"id\":\"0a8cf6ef-2070-4e35-b8d4-e52d6dd8bdcc\"},{\"id\":\"3b356d7c-3970-405a-b6eb-ef6bac3ded78\"},{\"id\":\"fbb1bcc4-18f1-4a72-94e8-a1cf9db2cb85\"},{\"id\":\"05800784-911f-48ae-b3c0-37c573fb84ce\"},{\"id\":\"8afaa32c-1366-42a8-82db-fd2604890c67\"},{\"id\":\"3431e8f1-45ec-4b85-b319-a8e85bec3908\"},{\"id\":\"1f197f3e-dca0-43d9-b440-83643d0837cb\"},{\"id\":\"3e966703-f0d8-45df-9a43-8b75835a0fc3\"},{\"id\":\"d2ae160e-b345-412d-9b3f-138bc9939f4d\"},{\"id\":\"7f4ef91b-46f3-498d-a8a4-1098d51c66b7\"}],\"cells\":{\"95a9b718-cb50-414a-89b1-efafc27fd7c0:9b5d1b40-97d9-4098-b7f3-a3825d1620b6\":{\"value\":\"Group\"},\"95a9b718-cb50-414a-89b1-efafc27fd7c0:157c70f6-6e9d-4519-889d-00437d72f63d\":{\"value\":\"Example\"},\"7f37a02e-c2e9-4a11-bc7e-24b99c808155:9b5d1b40-97d9-4098-b7f3-a3825d1620b6\":{\"value\":\"Grains\"},\"7f37a02e-c2e9-4a11-bc7e-24b99c808155:157c70f6-6e9d-4519-889d-00437d72f63d\":{\"value\":\"Rolled oats\"},\"88350651-2aca-4ce3-9664-c1a9df59e4a9:9b5d1b40-97d9-4098-b7f3-a3825d1620b6\":{\"value\":\"Protein\"},\"88350651-2aca-4ce3-9664-c1a9df59e4a9:157c70f6-6e9d-4519-889d-00437d72f63d\":{\"value\":\"Tofu\"},\"5f1797c1-c846-4347-8eab-814a692ae037:9b5d1b40-97d9-4098-b7f3-a3825d1620b6\":{\"value\":\"Vegetables\"},\"5f1797c1-c846-4347-8eab-814a692ae037:157c70f6-6e9d-4519-889d-00437d72f63d\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"ec0689a7-fb03-40ad-be2b-4df2887fa7a5\",\"name\":\"Ingredients\",\"sheet\":\"e5868b5d-4be3-4cc0-8647-a3da0c204472\",\"header\":\"e6fc1afc-aef3-404b-ba98-eb93a361d125\",\"columns\":[{\"id\":\"d8762d7c-dd25-4032-bf30-2d6fc5cafbe5\",\"name\":\"Ingredient\",\"column\":\"3ea39529-f80a-4ef5-9b7e-548c50a66f72\"},{\"id\":\"59c8c249-f87f-4603-89ef-1de19317e6bf\",\"name\":\"Serving (g)\",\"column\":\"5309bd6f-76aa-4fa6-9d6f-3dde866baf8c\"},{\"id\":\"4cd28cbd-89ea-4829-83e7-0796342b4613\",\"name\":\"Calories (kcal)\",\"column\":\"82e9736c-eeb5-49cd-885a-91f259dd8dac\"},{\"id\":\"9104cce9-e725-4861-a61a-9d9a8243eb20\",\"name\":\"Protein (g)\",\"column\":\"5212ca45-08ad-48f5-8327-d3b4127891f7\"},{\"id\":\"3d2c2232-3663-4757-9a17-c305f3e0f8c1\",\"name\":\"Conversion Unit\",\"column\":\"f9ad0ec7-8484-4a8c-8457-c47612206b67\"},{\"id\":\"cd7eb777-1e44-45b7-bc99-40a61bdf8aea\",\"name\":\"Calories per g\",\"column\":\"83f0b1e9-d842-4867-8d7e-f2414df40f8b\"}],\"rows\":[\"f6378696-f187-469a-a35f-945ecd801584\",\"a323a81b-b542-4edd-b545-5cedc3bc0582\",\"a839355f-17ef-4a5b-9636-c02aebfca512\",\"2da5258b-2c1b-4fac-a82f-8f7092551f32\",\"fbd59313-5a83-44b3-af11-855406186bcf\",\"2df803d3-4bdb-4233-9d59-846a784781dc\",\"2b604af3-7984-4ad6-b2a6-95e64ff0acef\",\"27829ff7-c098-4307-9678-9f08d5d46782\",\"c18382e7-7935-4132-92f9-90f68d745a63\",\"70f1474f-7f3f-4ced-9f62-1ca077dc8ddd\",\"ef7870d4-a146-4f3e-84db-f1e73c21a576\",\"69ba390a-aefa-45aa-84ca-1ee5e2aafa04\"]},{\"id\":\"450f938d-d337-4b15-86a2-8d1ebfa2d1a2\",\"name\":\"Meals\",\"sheet\":\"3be5ce32-a802-4d37-ba4d-71574fac97d3\",\"header\":\"d0d1c39c-a54c-405a-a96b-2551bc1bad1b\",\"columns\":[{\"id\":\"6ee8da0f-3ac6-46cb-8e0b-88ab37c4601e\",\"name\":\"Meal\",\"column\":\"b5931c47-856b-4e4f-a1bc-6c36090e4709\"},{\"id\":\"b58f0314-445c-4f06-8e90-122f9a02f136\",\"name\":\"Ingredient\",\"column\":\"1dd80cb4-a9ec-485f-923d-1c7aa17e694d\"},{\"id\":\"23e5d4f0-0dd3-494e-ae95-07a48a123967\",\"name\":\"Amount (g)\",\"column\":\"a09ddb42-dc4d-4d21-8a92-adefa770a2bd\"},{\"id\":\"3aa0b49d-aed2-431b-a168-5e620be75160\",\"name\":\"Calories\",\"column\":\"8dd5ab7a-aa15-4498-a798-a42440912ff3\"},{\"id\":\"d5acc00f-a905-4350-b697-50a96a7bea82\",\"name\":\"Notes\",\"column\":\"9125ce72-c104-49bf-98ab-87fb19e73bff\"}],\"rows\":[\"fbd276a8-7ea1-478b-9b0b-ce7fe5c88c05\",\"9cfca372-2941-489b-b58f-6057d40f4a0d\",\"8fa8b58a-4618-488e-b48d-67e0fef8a859\",\"87c73094-7b3e-4fc7-93f2-a042a35cc964\",\"c2c2edeb-37f3-47f4-af2d-e4879df3d90a\",\"15e0373b-8d6a-4eac-b069-2b6088f16e82\"]},{\"id\":\"57f5f6fc-a43f-477a-9c25-b61d59e5c7d3\",\"name\":\"Master\",\"sheet\":\"7f521e8f-9f8f-4139-a2b0-12f0af116709\",\"header\":\"325fe790-eb5e-4e73-bdc4-ae51719dfae5\",\"columns\":[{\"id\":\"8203ffc5-9360-4b9f-aa6a-34913d22c1e6\",\"name\":\"Date\",\"column\":\"84227fba-f219-4185-a494-bb439970167f\"},{\"id\":\"8040d0f6-0e1f-40e7-a88e-5423ce59df09\",\"name\":\"Food\",\"column\":\"8b276bf1-0d75-4ef2-b676-e546b8911494\"},{\"id\":\"07866db8-8ccf-4299-b3af-b69c3d89554f\",\"name\":\"Amount (g)\",\"column\":\"6bc0e9e2-c31b-4576-80e6-eb5dcd04c17b\"},{\"id\":\"2ac74fb8-6319-4b37-a208-f594a217ef5a\",\"name\":\"Calories\",\"column\":\"abaffb90-f6fa-4da7-83b4-86e57d4e3b6d\"},{\"id\":\"c255331a-28d4-44ab-ac31-6490614a32eb\",\"name\":\"Protein (g)\",\"column\":\"a077da04-b4b2-4325-98a1-974b0f9df8c4\"},{\"id\":\"9b37a1ad-f419-4302-995b-59bbbc554c30\",\"name\":\"Notes\",\"column\":\"009fc3b9-049b-4959-b2ba-a3ac4c33eba0\"}],\"rows\":[\"eb0ccb54-5ea9-4c43-ad07-3ef237f88df3\",\"2fe8db7c-c55b-4656-b0d1-e9728b6a33b0\",\"b2850dc7-6a2b-49f0-bec7-2b4cf7d3aae3\",\"718e866b-0ca9-43ab-9a8e-f7b20f0d29f5\"]},{\"id\":\"6f23de9d-fd7c-40c8-bb9a-34e26328baaf\",\"name\":\"Units\",\"sheet\":\"ae5b7260-d64f-4314-9c49-b5be14a3ac6a\",\"header\":\"35990c66-83eb-4668-94b3-4a9199d7ff68\",\"columns\":[{\"id\":\"2bd40dd7-f194-4c2e-896d-775a5f9da4cf\",\"name\":\"Unit\",\"column\":\"1aecf4be-34bf-4701-9c17-db2c6c7b2418\"},{\"id\":\"6be9294f-def3-4054-814d-26fbbc46d13c\",\"name\":\"Grams\",\"column\":\"01126c26-21f3-4355-a9ec-9cdabbf19c3a\"}],\"rows\":[\"e19a45bc-973e-43c5-a5e8-6d8a17d05e4f\",\"e577a223-0dec-495e-9e0c-2e0f3abf5fe3\",\"c217a064-09f0-4b55-a45f-a7892c306076\"]},{\"id\":\"e63b29b0-0607-46e7-9e80-22628fd08272\",\"name\":\"FoodGroups\",\"sheet\":\"a6dce900-5a94-4b2d-ad09-8eccd8eca164\",\"header\":\"95a9b718-cb50-414a-89b1-efafc27fd7c0\",\"columns\":[{\"id\":\"86b4305e-8e3e-47cf-95ef-466dbe0fae59\",\"name\":\"Group\",\"column\":\"9b5d1b40-97d9-4098-b7f3-a3825d1620b6\"},{\"id\":\"80e2a43e-fe1a-4cf4-b73e-35c66d6c4452\",\"name\":\"Example\",\"column\":\"157c70f6-6e9d-4519-889d-00437d72f63d\"}],\"rows\":[\"7f37a02e-c2e9-4a11-bc7e-24b99c808155\",\"88350651-2aca-4ce3-9664-c1a9df59e4a9\",\"5f1797c1-c846-4347-8eab-814a692ae037\"]}],\"names\":[],\"pickerSources\":{}}"
Received: "{\"schema\":1,\"id\":\"70768ac9-4f91-4473-a924-8597acf5a883\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"9ef7b2f7-a359-4d81-b8ab-560a9cb43299\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"dbbd826f-43be-4040-9d8e-082665669b3b\",\"label\":\"A\",\"width\":145},{\"id\":\"384f70fa-e0e6-4afb-9a5c-28225074b3a1\",\"label\":\"B\",\"width\":145},{\"id\":\"2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\",\"label\":\"C\",\"width\":145},{\"id\":\"7d03db23-29a3-4b8f-be81-c2bff2e8888d\",\"label\":\"D\",\"width\":145},{\"id\":\"49415d7c-419f-4aa3-b03e-04045f0226dd\",\"label\":\"E\",\"width\":145},{\"id\":\"3f992306-0404-4c52-bfa2-25659df552f8\",\"label\":\"F\",\"width\":145},{\"id\":\"463e7177-b27b-45c0-a751-c5698c39e1a2\",\"label\":\"G\",\"width\":145},{\"id\":\"9ce1f423-e62a-4184-87f4-cd65f6022f9f\",\"label\":\"H\",\"width\":145},{\"id\":\"e276ce11-7b02-4113-8dad-24a91d31c961\",\"label\":\"I\",\"width\":145},{\"id\":\"5a5d92da-86e2-4698-81fc-81f0fc17c120\",\"label\":\"J\",\"width\":145},{\"id\":\"202cf3fe-7269-48a7-802d-960172edd904\",\"label\":\"K\",\"width\":145},{\"id\":\"08680483-0d62-4c03-afa0-3a39d41b1178\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"06abdea7-a0e9-4cf4-bb16-a3aa5c925b87\"},{\"id\":\"7b89eece-e814-475a-80ab-10c5d5d88c86\"},{\"id\":\"f41c076e-201e-49a0-a089-3a72bfdfe257\"},{\"id\":\"601c1384-12dd-4195-9c20-7fd824d31266\"},{\"id\":\"772a1c48-c4e5-4561-9e52-3a1137588cab\"},{\"id\":\"f9a2141f-a0cf-427c-a046-12d3f4101f61\"},{\"id\":\"afe7bdf3-bb5e-4234-bba2-654e319bc771\"},{\"id\":\"7b79d3ce-d124-4c31-a46f-554c21ed4e32\"},{\"id\":\"7f0a336c-b00e-4ba3-9246-bd1dabf2e506\"},{\"id\":\"68c0895d-703c-42ee-86c0-226082388425\"},{\"id\":\"8d404425-cb99-4432-a9ce-670e052e83f9\"},{\"id\":\"c7e2f3ff-d741-400a-9d66-942f918b9506\"},{\"id\":\"d21cb767-8f0f-48f1-842e-11c8ea4e1d2d\"},{\"id\":\"0cfe33fb-7032-4b70-8d65-9db6cb52f636\"},{\"id\":\"874b63fa-53ed-42ec-ad5c-ac6b2b716089\"},{\"id\":\"3463061c-5370-4757-9a1d-678a84fc6340\"},{\"id\":\"ab44a9cc-ca7f-4101-8fa0-3326f315b89b\"},{\"id\":\"fdaa31b0-d682-4e14-a8f9-b1957434ed6a\"},{\"id\":\"6406f8fd-ea8a-402a-94f5-492126e199bd\"},{\"id\":\"78df8f94-ca83-43ef-b464-cb91b2cb0606\"},{\"id\":\"377dd094-c64b-4ee4-8d28-ebb2f1d15bec\"},{\"id\":\"92638192-b8b2-41b0-8a4e-28e5400d0a3f\"},{\"id\":\"6802151b-4e55-4637-922b-f85db48f690d\"},{\"id\":\"f9e39748-1cac-4a3d-b1b8-020ab95944dd\"},{\"id\":\"8266d3aa-1f75-493a-b9e1-5d7a0448f2ad\"},{\"id\":\"8c87094e-438c-4f74-90c1-bd0a237fa6a5\"},{\"id\":\"0ebd90f0-deea-4c2e-9ee4-fda179f807c7\"},{\"id\":\"516201de-09eb-4acb-b7fc-6b19dad6c9ab\"},{\"id\":\"d908b0fb-3c55-4af2-b90e-d5cd69a1d3e9\"},{\"id\":\"15af47f0-65db-4a6d-bb61-01c2d5777dd6\"},{\"id\":\"8e693af5-b147-4d26-9fed-d5b1ab00134e\"},{\"id\":\"2c6fbd1c-d039-4328-8ca3-46b0dfa6a11b\"},{\"id\":\"3d1d97a8-0457-4fe1-b3b3-4b40d8fbb679\"},{\"id\":\"f9964ddf-3873-46bd-8365-01db877a9733\"},{\"id\":\"b0431b07-bcf3-4070-bcf2-d84f430d810e\"},{\"id\":\"7bccf358-cfa0-4c0e-a636-aa6ec99b8db0\"},{\"id\":\"eab14db1-54ae-461f-9016-d0548849479c\"},{\"id\":\"42aff546-218f-4ef2-bdca-ead88e713447\"},{\"id\":\"e2bcb5fd-78b1-4d1e-ba24-cc0d2620e908\"},{\"id\":\"e5ed60b8-1446-4f89-bf1e-0552b1328b50\"},{\"id\":\"a9e6d05e-473f-4a27-9d48-199d34aaafab\"},{\"id\":\"147df736-11a4-4514-8df8-34f955dffc18\"},{\"id\":\"8f0e0ce6-28fb-420f-890f-48de2677ba26\"},{\"id\":\"8493f9fa-3ee6-4dc0-afae-90324f76dbc4\"},{\"id\":\"78fa2bdb-d9c6-400b-b143-1cee8760230f\"},{\"id\":\"b022f19a-a48b-45e2-ad6d-52badd944f59\"},{\"id\":\"4fb8639c-24dc-45fb-b684-5b407d018df4\"},{\"id\":\"17c925fb-1fe5-4a69-8a22-4aba5d97f38a\"},{\"id\":\"5656f18f-cd9f-421c-8e7e-cf62e53a5a24\"},{\"id\":\"9aec8ced-706e-4beb-b16b-fb87c534cdfa\"},{\"id\":\"ec166745-45ca-43ee-93a4-28dd7c33cc2f\"},{\"id\":\"88b812b7-788d-4f5c-a704-27ecf0fc7f7c\"},{\"id\":\"95796ccf-ce3d-4f52-acf5-cb3b8eff5f2f\"},{\"id\":\"65ffa013-3184-4475-a5a9-c7b5a50c6ce5\"},{\"id\":\"0f4cbaae-c2ab-4cae-b28a-e25d34bf8fac\"},{\"id\":\"d8d91051-8cae-4277-b508-c1b23ce39e4e\"},{\"id\":\"04c6bf9e-164a-47dc-9a7d-262bdbbf2e66\"},{\"id\":\"1325bd55-df31-448a-b73a-781299a7ee28\"},{\"id\":\"5b59453a-23cb-46a1-b130-924a5d1aed82\"},{\"id\":\"7925c1b2-039f-4a13-b39a-0eeef60abd11\"},{\"id\":\"d7e2f3e1-d84c-4990-847c-f8130d7c8ced\"},{\"id\":\"c3ca242c-dd35-413a-b5fe-3421bb1e4fad\"},{\"id\":\"07ae6763-ba70-4cc3-b9e4-9d95777f587c\"},{\"id\":\"d4b3dad7-b104-4e00-9d98-a91f4c864121\"},{\"id\":\"028e5767-501b-4ade-9c55-c79ba52611e5\"},{\"id\":\"712f8ea5-3d70-41fb-9273-2cdce7948313\"},{\"id\":\"7a2e9bd4-da7e-4e3f-a712-651f2329aefe\"},{\"id\":\"713219bc-52f7-410e-867f-f73fc478bf0c\"},{\"id\":\"164c69e8-e4ea-4a70-820d-d9c9457332bd\"},{\"id\":\"806e70fe-4adc-4902-933e-ece29cc36ced\"},{\"id\":\"17068c53-2d29-45f5-8591-d63515d073c4\"},{\"id\":\"14c98abc-da7b-456e-8bdb-6c6d74ab3cd8\"},{\"id\":\"367a25ff-f8fa-4e70-b61b-b89749ba1cca\"},{\"id\":\"754c8268-5942-45ec-b61b-42b131310491\"},{\"id\":\"b02a3e57-a09f-4ca0-ba67-57f7bbe0dd11\"},{\"id\":\"28e91bc5-ef79-4994-bacc-98c6d4e0abd2\"},{\"id\":\"a0c7cef2-38cd-42cd-87e7-634d574546c6\"},{\"id\":\"a38eb5a5-96eb-4f03-b1cf-83e1618098cf\"},{\"id\":\"fb9a48bd-4c5f-4608-b25e-37259177903d\"},{\"id\":\"42b6aa4b-bfb2-40d6-936f-2d0374a00bc1\"}],\"cells\":{\"06abdea7-a0e9-4cf4-bb16-a3aa5c925b87:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Ingredient\"},\"06abdea7-a0e9-4cf4-bb16-a3aa5c925b87:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":\"Serving (g)\"},\"06abdea7-a0e9-4cf4-bb16-a3aa5c925b87:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":\"Calories (kcal)\"},\"06abdea7-a0e9-4cf4-bb16-a3aa5c925b87:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":\"Protein (g)\"},\"06abdea7-a0e9-4cf4-bb16-a3aa5c925b87:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"Conversion Unit\"},\"06abdea7-a0e9-4cf4-bb16-a3aa5c925b87:3f992306-0404-4c52-bfa2-25659df552f8\":{\"value\":\"Calories per g\"},\"7b89eece-e814-475a-80ab-10c5d5d88c86:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Rolled oats\"},\"7b89eece-e814-475a-80ab-10c5d5d88c86:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":40},\"7b89eece-e814-475a-80ab-10c5d5d88c86:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":150},\"7b89eece-e814-475a-80ab-10c5d5d88c86:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":5},\"7b89eece-e814-475a-80ab-10c5d5d88c86:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"cup\"},\"7b89eece-e814-475a-80ab-10c5d5d88c86:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"f41c076e-201e-49a0-a089-3a72bfdfe257:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Greek yogurt\"},\"f41c076e-201e-49a0-a089-3a72bfdfe257:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":170},\"f41c076e-201e-49a0-a089-3a72bfdfe257:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":100},\"f41c076e-201e-49a0-a089-3a72bfdfe257:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":17},\"f41c076e-201e-49a0-a089-3a72bfdfe257:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"tub\"},\"f41c076e-201e-49a0-a089-3a72bfdfe257:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"601c1384-12dd-4195-9c20-7fd824d31266:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Blueberries\"},\"601c1384-12dd-4195-9c20-7fd824d31266:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":100},\"601c1384-12dd-4195-9c20-7fd824d31266:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":57},\"601c1384-12dd-4195-9c20-7fd824d31266:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":0.7},\"601c1384-12dd-4195-9c20-7fd824d31266:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"g\"},\"601c1384-12dd-4195-9c20-7fd824d31266:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"772a1c48-c4e5-4561-9e52-3a1137588cab:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Red lentils\"},\"772a1c48-c4e5-4561-9e52-3a1137588cab:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":100},\"772a1c48-c4e5-4561-9e52-3a1137588cab:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":116},\"772a1c48-c4e5-4561-9e52-3a1137588cab:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":9},\"772a1c48-c4e5-4561-9e52-3a1137588cab:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"g\"},\"772a1c48-c4e5-4561-9e52-3a1137588cab:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"f9a2141f-a0cf-427c-a046-12d3f4101f61:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Brown rice\"},\"f9a2141f-a0cf-427c-a046-12d3f4101f61:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":100},\"f9a2141f-a0cf-427c-a046-12d3f4101f61:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":123},\"f9a2141f-a0cf-427c-a046-12d3f4101f61:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":2.7},\"f9a2141f-a0cf-427c-a046-12d3f4101f61:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"g\"},\"f9a2141f-a0cf-427c-a046-12d3f4101f61:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"afe7bdf3-bb5e-4234-bba2-654e319bc771:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Chickpeas\"},\"afe7bdf3-bb5e-4234-bba2-654e319bc771:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":100},\"afe7bdf3-bb5e-4234-bba2-654e319bc771:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":164},\"afe7bdf3-bb5e-4234-bba2-654e319bc771:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":8.9},\"afe7bdf3-bb5e-4234-bba2-654e319bc771:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"g\"},\"afe7bdf3-bb5e-4234-bba2-654e319bc771:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"7b79d3ce-d124-4c31-a46f-554c21ed4e32:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Baby spinach\"},\"7b79d3ce-d124-4c31-a46f-554c21ed4e32:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":30},\"7b79d3ce-d124-4c31-a46f-554c21ed4e32:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":7},\"7b79d3ce-d124-4c31-a46f-554c21ed4e32:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":0.9},\"7b79d3ce-d124-4c31-a46f-554c21ed4e32:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"cup\"},\"7b79d3ce-d124-4c31-a46f-554c21ed4e32:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"7f0a336c-b00e-4ba3-9246-bd1dabf2e506:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Salmon\"},\"7f0a336c-b00e-4ba3-9246-bd1dabf2e506:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":100},\"7f0a336c-b00e-4ba3-9246-bd1dabf2e506:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":208},\"7f0a336c-b00e-4ba3-9246-bd1dabf2e506:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":20},\"7f0a336c-b00e-4ba3-9246-bd1dabf2e506:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"g\"},\"7f0a336c-b00e-4ba3-9246-bd1dabf2e506:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"68c0895d-703c-42ee-86c0-226082388425:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Avocado\"},\"68c0895d-703c-42ee-86c0-226082388425:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":100},\"68c0895d-703c-42ee-86c0-226082388425:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":160},\"68c0895d-703c-42ee-86c0-226082388425:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":2},\"68c0895d-703c-42ee-86c0-226082388425:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"g\"},\"68c0895d-703c-42ee-86c0-226082388425:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"8d404425-cb99-4432-a9ce-670e052e83f9:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Olive oil\"},\"8d404425-cb99-4432-a9ce-670e052e83f9:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":14},\"8d404425-cb99-4432-a9ce-670e052e83f9:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":119},\"8d404425-cb99-4432-a9ce-670e052e83f9:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":0},\"8d404425-cb99-4432-a9ce-670e052e83f9:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"tbsp\"},\"8d404425-cb99-4432-a9ce-670e052e83f9:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"c7e2f3ff-d741-400a-9d66-942f918b9506:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Egg\"},\"c7e2f3ff-d741-400a-9d66-942f918b9506:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":50},\"c7e2f3ff-d741-400a-9d66-942f918b9506:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":72},\"c7e2f3ff-d741-400a-9d66-942f918b9506:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":6.3},\"c7e2f3ff-d741-400a-9d66-942f918b9506:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"each\"},\"c7e2f3ff-d741-400a-9d66-942f918b9506:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"d21cb767-8f0f-48f1-842e-11c8ea4e1d2d:dbbd826f-43be-4040-9d8e-082665669b3b\":{\"value\":\"Tofu\"},\"d21cb767-8f0f-48f1-842e-11c8ea4e1d2d:384f70fa-e0e6-4afb-9a5c-28225074b3a1\":{\"value\":100},\"d21cb767-8f0f-48f1-842e-11c8ea4e1d2d:2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\":{\"value\":144},\"d21cb767-8f0f-48f1-842e-11c8ea4e1d2d:7d03db23-29a3-4b8f-be81-c2bff2e8888d\":{\"value\":17},\"d21cb767-8f0f-48f1-842e-11c8ea4e1d2d:49415d7c-419f-4aa3-b03e-04045f0226dd\":{\"value\":\"g\"},\"d21cb767-8f0f-48f1-842e-11c8ea4e1d2d:3f992306-0404-4c52-bfa2-25659df552f8\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"7a8b888c-725c-493d-be27-f4cba63aa02f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"columns\":[\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"71feb642-9632-4ed6-b926-fe1de55873af\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"41862e2d-4115-4968-b241-3c9a46e6c0cb\",\"label\":\"A\",\"width\":145},{\"id\":\"c043a95f-683d-4b3d-a175-0b790e67e564\",\"label\":\"B\",\"width\":145},{\"id\":\"f11d32a2-1e61-4c02-bb42-3f44390c553f\",\"label\":\"C\",\"width\":145},{\"id\":\"65622593-d3fa-4887-b762-248faa6562c6\",\"label\":\"D\",\"width\":145},{\"id\":\"4774994c-93f8-4940-b22b-fb23b6fd77ed\",\"label\":\"E\",\"width\":145},{\"id\":\"bec42df4-336b-4c52-92d3-2e5f3e0489ea\",\"label\":\"F\",\"width\":145},{\"id\":\"daac98f0-5b48-4534-8d73-b017790abe70\",\"label\":\"G\",\"width\":145},{\"id\":\"104e2d54-7afb-446b-a19e-ccc9536a0e44\",\"label\":\"H\",\"width\":145},{\"id\":\"3939e145-a07f-420d-b5a7-fb061766e036\",\"label\":\"I\",\"width\":145},{\"id\":\"b2ba7af0-05b5-4800-99d8-f42d3fb95c6d\",\"label\":\"J\",\"width\":145},{\"id\":\"58edaa3e-9e00-4fb2-9c60-d91af2205714\",\"label\":\"K\",\"width\":145},{\"id\":\"1851744b-cbb1-4c2c-b1db-05fe33c31a8d\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"29522420-382e-4dcb-8392-c6ef87a53788\"},{\"id\":\"5ebdcac3-51d6-4448-8b14-461bd683d62a\"},{\"id\":\"878cefc9-414a-43d6-9471-271c113a4173\"},{\"id\":\"b0f9f1fd-f630-4666-876b-bfb8e84c1af4\"},{\"id\":\"234dd2d4-0924-4106-a67b-fda508583dde\"},{\"id\":\"aa9b7786-e536-4b4d-9abd-b2399f779063\"},{\"id\":\"9a61d89f-5378-42ae-9986-1de5796b9089\"},{\"id\":\"6ae58015-5af0-4c6e-9a51-74abb9e54a07\"},{\"id\":\"6fc3d0ef-6a5b-4bd1-ac2d-e8866e11049d\"},{\"id\":\"6caf5911-20bd-47b9-9448-d8ac57325e1e\"},{\"id\":\"191428f8-103a-4b8f-a6f6-794e16953997\"},{\"id\":\"1af54b69-75c4-4043-ba57-cd4ac8cda9e7\"},{\"id\":\"aa1f782d-e67a-4047-92f6-ada8fc9c60d4\"},{\"id\":\"ae691d2d-a676-48a2-a678-2920cd99751b\"},{\"id\":\"7540dc1f-a894-44af-bdd4-a61bf621e675\"},{\"id\":\"b4974e0c-5d88-41b8-b4ce-6e8d9897c4b1\"},{\"id\":\"7adbb3bc-593e-4595-8a16-b7e67bd7b370\"},{\"id\":\"da13380e-8961-4f7e-b043-0755637a9391\"},{\"id\":\"af56273a-0e8c-4386-af98-5aba2989b649\"},{\"id\":\"8cd02bad-e8b0-47e5-83eb-d56cf9ea9408\"},{\"id\":\"6e6da325-cf6c-4468-8811-d259d82b404f\"},{\"id\":\"c704c6f7-af50-44fc-a29b-1e9dc4d2ba1f\"},{\"id\":\"5768bf8a-2626-4639-ac32-9ef710011a76\"},{\"id\":\"f5d15375-99f0-4bf9-a55f-a78c80e8410c\"},{\"id\":\"7ec215f3-da9a-4dea-bd66-17e03790b95d\"},{\"id\":\"a37743a3-9c09-47fc-9ee6-67d5e8fdae82\"},{\"id\":\"0511555c-c17b-456b-ae09-244bad4cac63\"},{\"id\":\"c68abf7b-aecf-4a35-8646-3b5afe4b6e7f\"},{\"id\":\"b3b9f137-bc4c-46f5-b434-b4dd5b2ac844\"},{\"id\":\"81a7fcfc-5b0b-4f93-8aa3-1a78df793a2e\"},{\"id\":\"7ad47dc5-a602-4944-a033-c52562551bdd\"},{\"id\":\"6efdaba2-79d4-4a14-af1e-8f1f877d8558\"},{\"id\":\"4ad56c53-d5d9-4b34-8e5a-1090eed4225e\"},{\"id\":\"6d37f5ea-09e0-4e68-a7d7-add8a100b288\"},{\"id\":\"07aea22a-6ff4-460c-a35a-eb263bcfc74a\"},{\"id\":\"8bd386b4-c052-4607-ae1d-cf23f58bc021\"},{\"id\":\"eb61a921-1644-49c6-8ec1-cea600aed69a\"},{\"id\":\"3f5d60be-839c-4fde-8cdf-fcce493a110b\"},{\"id\":\"43ec88ea-d85d-435d-aab2-dc17aaee8b9d\"},{\"id\":\"9d0a4cfc-bff1-4ddb-aaed-11e9d81a7ce3\"},{\"id\":\"6aa7a086-5214-4e5d-9d84-dcb4c77e82d6\"},{\"id\":\"d726685d-f24b-4a43-a780-79be49b19a13\"},{\"id\":\"cc265632-0173-4c48-b524-a4f0704450bf\"},{\"id\":\"eb737cac-605e-44ee-8473-2021b5ffe237\"},{\"id\":\"a60d5956-d14d-4b80-82c7-c45b0e4e7a0b\"},{\"id\":\"504dd73f-3baa-4bde-b74a-aa65c73cdb44\"},{\"id\":\"76265a74-01e8-47b6-a04a-a3445badc220\"},{\"id\":\"5b958811-915e-4b48-af8a-708a7c7401c5\"},{\"id\":\"7061410c-f190-4860-a74f-9bc2c1093534\"},{\"id\":\"42130b14-5fd9-490f-932c-e8fd3e10c4a4\"},{\"id\":\"c90fce10-89dd-42e8-b6ad-ecddc18909ec\"},{\"id\":\"bf65b2f4-5a96-490f-afab-cf0e61325802\"},{\"id\":\"d6a873df-bbf5-4227-9082-d94db5530b5b\"},{\"id\":\"4809e63b-336e-44f9-a608-ea31b59b1231\"},{\"id\":\"e8ef5046-c43d-47e7-aaa5-42bca0612e7c\"},{\"id\":\"0f5c0145-281f-4ba7-a437-d55bedb7ef05\"},{\"id\":\"619c4c42-0e5e-4fc0-94ce-52dffc68edf4\"},{\"id\":\"128d4a04-ab53-4a44-b3ca-c56a08d00b65\"},{\"id\":\"d060b77d-117b-4201-8367-3dd21c1458b0\"},{\"id\":\"f47e7c53-09fd-4780-9df3-fd6a65637b2c\"},{\"id\":\"0fc77885-229b-42af-a989-49a37c96e43c\"},{\"id\":\"9ae45963-9181-4121-a30c-2966e9c0c15b\"},{\"id\":\"904be373-e65c-4ca6-bd56-10b3145fed0a\"},{\"id\":\"095f8ab6-c428-477e-a7b8-9065a32ac9ec\"},{\"id\":\"80b5fcb0-ade3-45ee-920b-22b24744ace1\"},{\"id\":\"d26f67cc-f8aa-40dc-8d06-6517b569a9e9\"},{\"id\":\"a989f0cc-3396-4b50-aa18-f2be95932bde\"},{\"id\":\"a78594b8-d1d2-4bed-b86f-7ed6af5080f7\"},{\"id\":\"97cffd47-8ce0-4e19-871d-d7c552854a35\"},{\"id\":\"8be28527-f2e0-4c82-83d5-6909b200456d\"},{\"id\":\"a8ce2c43-5059-4832-9c91-96c4e086bcb5\"},{\"id\":\"a3358897-3771-4d95-8d42-2556061159d0\"},{\"id\":\"193d5e4e-d178-401e-9057-641b4bb5aca2\"},{\"id\":\"ecee6123-c516-4388-8c3a-4734d5e4ab16\"},{\"id\":\"1e8efa3d-d449-463e-a1f7-8b3a2a508131\"},{\"id\":\"e701d0c4-51dd-41d8-93b8-f8905c4b3f9a\"},{\"id\":\"86d50ee3-aecb-46f9-9f0b-e9fa1cb714a6\"},{\"id\":\"88645ee3-c6b7-40dc-9c61-3bfe2c78f078\"},{\"id\":\"36a49659-cc9b-4927-90a8-1b13bc47423e\"},{\"id\":\"16a390d4-dfee-4239-ac1b-cf64e6173bee\"},{\"id\":\"2bde1b72-f4ad-4a2b-af6c-8f5afa4bb534\"},{\"id\":\"ad8e516b-17d7-4109-bce1-48081f61d711\"},{\"id\":\"e17fc063-95e3-430b-a1af-dd3db3e154fd\"},{\"id\":\"1cebea19-b34b-4b42-bfad-9aa972d29e38\"},{\"id\":\"869216ca-ed6a-4004-915c-eb3a162fa74e\"},{\"id\":\"8ace7cf4-e09b-4b03-a7cc-598d09501c0f\"},{\"id\":\"3514e5fa-91de-4891-ba93-32e14e989b98\"},{\"id\":\"36074903-8dd2-456f-afbb-33832edabc63\"},{\"id\":\"e2778ec6-d750-4aca-9113-aa99e9987b92\"},{\"id\":\"e6fc30ad-b83d-4c68-a06a-dfb17f4239a3\"},{\"id\":\"0403a563-84c5-4366-a412-7e37f6c69b0a\"},{\"id\":\"b736acbb-aad4-4210-8061-cdf3c2a06a80\"},{\"id\":\"b7302717-746c-4e56-b62c-0ece6bc50432\"},{\"id\":\"e81f6943-18a9-4349-998e-aeacdf94639a\"},{\"id\":\"2a70b926-bc89-4782-ae4c-7f046bf411dc\"},{\"id\":\"8a540ef9-87e2-4385-8817-a4dd77db39a6\"},{\"id\":\"7dc55ab5-11dd-49a8-9f3a-0ff9c5cf7bfa\"},{\"id\":\"7a52981f-a9dc-421d-9fae-85b6d1316ded\"},{\"id\":\"29833704-0c6c-4d87-907e-cbfab188a614\"},{\"id\":\"22fc168b-65d4-478d-9e41-889cbb33f957\"}],\"cells\":{\"29522420-382e-4dcb-8392-c6ef87a53788:41862e2d-4115-4968-b241-3c9a46e6c0cb\":{\"value\":\"Meal\"},\"29522420-382e-4dcb-8392-c6ef87a53788:c043a95f-683d-4b3d-a175-0b790e67e564\":{\"value\":\"Ingredient\"},\"29522420-382e-4dcb-8392-c6ef87a53788:f11d32a2-1e61-4c02-bb42-3f44390c553f\":{\"value\":\"Amount (g)\"},\"29522420-382e-4dcb-8392-c6ef87a53788:65622593-d3fa-4887-b762-248faa6562c6\":{\"value\":\"Calories\"},\"29522420-382e-4dcb-8392-c6ef87a53788:4774994c-93f8-4940-b22b-fb23b6fd77ed\":{\"value\":\"Notes\"},\"5ebdcac3-51d6-4448-8b14-461bd683d62a:41862e2d-4115-4968-b241-3c9a46e6c0cb\":{\"value\":\"Blueberry breakfast\"},\"5ebdcac3-51d6-4448-8b14-461bd683d62a:c043a95f-683d-4b3d-a175-0b790e67e564\":{\"value\":\"Rolled oats\"},\"5ebdcac3-51d6-4448-8b14-461bd683d62a:f11d32a2-1e61-4c02-bb42-3f44390c553f\":{\"value\":60},\"5ebdcac3-51d6-4448-8b14-461bd683d62a:65622593-d3fa-4887-b762-248faa6562c6\":{\"value\":225},\"5ebdcac3-51d6-4448-8b14-461bd683d62a:4774994c-93f8-4940-b22b-fb23b6fd77ed\":{\"value\":\"Photo: breakfast-demo.png\"},\"878cefc9-414a-43d6-9471-271c113a4173:41862e2d-4115-4968-b241-3c9a46e6c0cb\":{\"value\":\"Blueberry breakfast\"},\"878cefc9-414a-43d6-9471-271c113a4173:c043a95f-683d-4b3d-a175-0b790e67e564\":{\"value\":\"Greek yogurt\"},\"878cefc9-414a-43d6-9471-271c113a4173:f11d32a2-1e61-4c02-bb42-3f44390c553f\":{\"value\":170},\"878cefc9-414a-43d6-9471-271c113a4173:65622593-d3fa-4887-b762-248faa6562c6\":{\"value\":100},\"878cefc9-414a-43d6-9471-271c113a4173:4774994c-93f8-4940-b22b-fb23b6fd77ed\":{\"value\":\"High-protein breakfast\"},\"b0f9f1fd-f630-4666-876b-bfb8e84c1af4:41862e2d-4115-4968-b241-3c9a46e6c0cb\":{\"value\":\"Blueberry breakfast\"},\"b0f9f1fd-f630-4666-876b-bfb8e84c1af4:c043a95f-683d-4b3d-a175-0b790e67e564\":{\"value\":\"Blueberries\"},\"b0f9f1fd-f630-4666-876b-bfb8e84c1af4:f11d32a2-1e61-4c02-bb42-3f44390c553f\":{\"value\":80},\"b0f9f1fd-f630-4666-876b-bfb8e84c1af4:65622593-d3fa-4887-b762-248faa6562c6\":{\"value\":46},\"b0f9f1fd-f630-4666-876b-bfb8e84c1af4:4774994c-93f8-4940-b22b-fb23b6fd77ed\":{\"value\":\"Fresh fruit\"},\"234dd2d4-0924-4106-a67b-fda508583dde:41862e2d-4115-4968-b241-3c9a46e6c0cb\":{\"value\":\"Lentil bowl\"},\"234dd2d4-0924-4106-a67b-fda508583dde:c043a95f-683d-4b3d-a175-0b790e67e564\":{\"value\":\"Red lentils\"},\"234dd2d4-0924-4106-a67b-fda508583dde:f11d32a2-1e61-4c02-bb42-3f44390c553f\":{\"value\":180},\"234dd2d4-0924-4106-a67b-fda508583dde:65622593-d3fa-4887-b762-248faa6562c6\":{\"value\":209},\"234dd2d4-0924-4106-a67b-fda508583dde:4774994c-93f8-4940-b22b-fb23b6fd77ed\":{\"value\":\"Batch cooked\"},\"aa9b7786-e536-4b4d-9abd-b2399f779063:41862e2d-4115-4968-b241-3c9a46e6c0cb\":{\"value\":\"Lentil bowl\"},\"aa9b7786-e536-4b4d-9abd-b2399f779063:c043a95f-683d-4b3d-a175-0b790e67e564\":{\"value\":\"Baby spinach\"},\"aa9b7786-e536-4b4d-9abd-b2399f779063:f11d32a2-1e61-4c02-bb42-3f44390c553f\":{\"value\":30},\"aa9b7786-e536-4b4d-9abd-b2399f779063:65622593-d3fa-4887-b762-248faa6562c6\":{\"value\":7},\"aa9b7786-e536-4b4d-9abd-b2399f779063:4774994c-93f8-4940-b22b-fb23b6fd77ed\":{\"value\":\"Add after cooking\"},\"9a61d89f-5378-42ae-9986-1de5796b9089:41862e2d-4115-4968-b241-3c9a46e6c0cb\":{\"value\":\"Salmon rice bowl\"},\"9a61d89f-5378-42ae-9986-1de5796b9089:c043a95f-683d-4b3d-a175-0b790e67e564\":{\"value\":\"Salmon\"},\"9a61d89f-5378-42ae-9986-1de5796b9089:f11d32a2-1e61-4c02-bb42-3f44390c553f\":{\"value\":150},\"9a61d89f-5378-42ae-9986-1de5796b9089:65622593-d3fa-4887-b762-248faa6562c6\":{\"value\":312},\"9a61d89f-5378-42ae-9986-1de5796b9089:4774994c-93f8-4940-b22b-fb23b6fd77ed\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"856a97db-72b2-4d8b-8f03-9ae336a945f4\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"6b192255-273b-40d8-a141-bbf92cfd596f\",\"label\":\"A\",\"width\":145},{\"id\":\"d9560dce-6c75-46aa-86b0-037804aaa7d1\",\"label\":\"B\",\"width\":145},{\"id\":\"20a77237-1d39-4e32-a8e5-d3b107b99e61\",\"label\":\"C\",\"width\":145},{\"id\":\"473b7351-cfb5-4e7c-8324-a251477fb4e2\",\"label\":\"D\",\"width\":145},{\"id\":\"207a1bb7-951f-4e0e-90a4-dae8fc626087\",\"label\":\"E\",\"width\":145},{\"id\":\"bf0fca92-3e8a-40cb-a199-d553fafc3696\",\"label\":\"F\",\"width\":145},{\"id\":\"998528a8-84f4-4ebb-a5ee-5cf6b351492e\",\"label\":\"G\",\"width\":145},{\"id\":\"609c1df1-02df-4c1c-9a13-111de029b2d3\",\"label\":\"H\",\"width\":145},{\"id\":\"8ee548c3-6a1b-4f43-87cf-4843ab62b001\",\"label\":\"I\",\"width\":145},{\"id\":\"38587ffa-c16e-469f-a8fe-8f3acb794aeb\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"3eabbb67-f3ed-4eb5-b33e-c723facc6d99\"},{\"id\":\"cf5292eb-ca2c-424d-996a-f14f4f8075a6\"},{\"id\":\"6ef52cd3-b41b-4809-8bef-4e28a439b4c8\"},{\"id\":\"721f89e8-d326-42fc-ba38-815370f8d1fb\"},{\"id\":\"56e55aaf-189a-4e7c-9873-659f0d922e0c\"},{\"id\":\"60afac78-14e4-4c5b-ab89-e4bf7ab185a8\"},{\"id\":\"7fcec00e-ffc6-4bc4-b470-fa6ee8219688\"},{\"id\":\"1e497346-80a2-43df-814b-4af0b2408b45\"},{\"id\":\"b9a1a795-f6a5-4e17-b02e-40f0f8cd9e4e\"},{\"id\":\"7eb4e9e6-37d6-438f-b3bd-4fd27e50a910\"},{\"id\":\"4a359c20-09ca-403f-9fc0-96b7ab404a2b\"},{\"id\":\"33e65ce3-389b-4736-9c90-be6b11eb74a4\"},{\"id\":\"8bc91bac-23b4-4991-82c3-8ce4c70c98a7\"},{\"id\":\"1c7067df-ab20-4b82-b1e4-3fec687d5662\"},{\"id\":\"407bf3da-109c-4c07-a2ed-88151318e380\"},{\"id\":\"d5edef47-43d9-4c05-9e2d-3dd8f9bbe6d4\"},{\"id\":\"db9dd2fb-bfc6-4959-9127-de09c7d8314f\"},{\"id\":\"806dad3a-f3b5-43ee-8e96-634ddc212dcb\"},{\"id\":\"f2035fd6-d72b-43c0-b0e1-0109be1a114d\"},{\"id\":\"f873a623-9f09-4d81-b60c-45223ca938d6\"},{\"id\":\"61494a29-3e65-424f-9656-4527196b035b\"},{\"id\":\"0d75518e-26d5-4c18-82ec-66db8362d018\"},{\"id\":\"aafbb340-172f-4673-a2d1-5e6d26b3315d\"},{\"id\":\"f28f9b40-91af-4404-bfc3-c5bafb1edd04\"},{\"id\":\"a845fee4-da88-4861-9f2a-4a2579d597d5\"},{\"id\":\"eddec7f1-7c37-4a62-8900-6cf978e0328e\"},{\"id\":\"8a70aa44-9c8d-4666-84d1-54e1ae21b7da\"},{\"id\":\"d8faa45c-f564-472a-a511-959ee14aef8f\"},{\"id\":\"b4b8a6d1-1691-410b-ad54-aa63f1b6ffe4\"},{\"id\":\"85cbd654-3ba3-47b7-b7ec-babde52bba60\"},{\"id\":\"a752309c-b1b5-492f-bfcc-f916d7ec1e7d\"},{\"id\":\"7faf51da-4c53-4469-afc2-5ed99f6acf9a\"},{\"id\":\"30619f2e-bd12-485e-8823-65e81bf4ae74\"},{\"id\":\"c8f9cb07-1d14-4ddb-8e3a-7bda2145f13b\"},{\"id\":\"8e48b54d-e80a-4798-959a-3794df630a9b\"},{\"id\":\"04bd609c-9941-41b1-9489-5302cf55dfad\"},{\"id\":\"c6a064ab-fe5f-49bd-b245-cfbbf91f60e2\"},{\"id\":\"fcea6289-57c4-42ee-b15c-4b18ae93681b\"},{\"id\":\"b9226c03-38eb-48c7-b172-6595e760c4ba\"},{\"id\":\"06bddaa9-00ca-4580-a032-36bf2eacea40\"},{\"id\":\"4de4401d-a249-494e-97da-0160b091a834\"},{\"id\":\"369b3d0a-9321-4e93-b202-398b51d8369c\"},{\"id\":\"b0f2e57f-2181-4936-8e46-30c38d2167b6\"},{\"id\":\"ff17939d-3102-4c0b-8516-dfbd7650ec73\"},{\"id\":\"9f5e1324-2c2f-4ac9-a04c-cdbd3686f5e7\"},{\"id\":\"c5666a5f-dde7-4dc3-9e02-e0ab71815881\"},{\"id\":\"097e06a2-b185-4ba0-bbac-e2c0e9fa33c6\"},{\"id\":\"eb1a3d68-b007-48bf-b705-7ea9a0c44af2\"},{\"id\":\"4fc0f62c-7a36-458c-ac23-b2c73b71a9f1\"},{\"id\":\"c749b004-0a2d-44a4-bcf4-44d9037b569a\"},{\"id\":\"73e90566-29c6-4e9b-865c-b2ba29dde0ba\"},{\"id\":\"d7134e22-c090-4827-902a-058af7b278f9\"},{\"id\":\"9c23ef7f-84b7-45d2-b996-5493d490e22f\"},{\"id\":\"98fb0d88-1497-4c33-9c6d-dda3ac1e74c6\"},{\"id\":\"387df22d-7103-4459-a20b-233b9669dbe8\"},{\"id\":\"13a17fae-5810-4ff9-8db0-98c833f0e7af\"},{\"id\":\"998e6f78-4b70-4b0c-8e4d-fea31858f414\"},{\"id\":\"0c26d7cb-5e8d-4ee2-867e-3c7b81c43301\"},{\"id\":\"509d1bab-91f5-44a8-8ad8-63cb1be8908c\"},{\"id\":\"1122a558-fdd3-4542-b48e-6a90b4d8448c\"},{\"id\":\"ba06c99b-3c95-43cf-8ab8-597c4ec9ad61\"},{\"id\":\"5785b384-c7a0-4f03-8c4c-77fe55cf2162\"},{\"id\":\"1e7d3c9a-2078-4437-8a0f-247f5990a732\"},{\"id\":\"6be4af98-c9a3-4654-a7b4-d9eb1fd38f59\"},{\"id\":\"d2accf41-45f0-423a-8501-4d4c334a790b\"},{\"id\":\"ada868fe-e246-473a-a238-d3c6c74155b6\"},{\"id\":\"6d8691f6-3f6a-4ae3-a267-ed9c2b90c072\"},{\"id\":\"13e60e74-6c7e-4021-a06a-8253ed28aaec\"},{\"id\":\"90ed0857-e25d-4111-b347-10d1d41f6abd\"},{\"id\":\"3ca7c891-4ee7-464d-b728-d4fd5158d655\"},{\"id\":\"e20afbc1-d3f2-42c8-9d14-b629594c44d4\"},{\"id\":\"dccf2384-41ca-491e-b5e5-eaee712eaeef\"},{\"id\":\"61eb97fd-a7e3-46ba-be12-15b26797c4ef\"},{\"id\":\"fed35720-bc0d-4af0-919c-359358d50608\"},{\"id\":\"5161c071-e0e0-4f62-be20-0f954c6d2079\"},{\"id\":\"a9fb0f86-40d8-4be6-b221-f9699e3a2840\"},{\"id\":\"b332dbb9-b2a3-4c65-a5db-b7097727455e\"},{\"id\":\"b5a171af-d84b-4184-9864-0a2dbde593fa\"},{\"id\":\"5fd1b919-d71b-499c-a1d7-75350adceaa6\"},{\"id\":\"28ca29ab-7c94-492d-961f-bfd525e9ba48\"}],\"cells\":{\"3eabbb67-f3ed-4eb5-b33e-c723facc6d99:6b192255-273b-40d8-a141-bbf92cfd596f\":{\"value\":\"Date\"},\"3eabbb67-f3ed-4eb5-b33e-c723facc6d99:d9560dce-6c75-46aa-86b0-037804aaa7d1\":{\"value\":\"Food\"},\"3eabbb67-f3ed-4eb5-b33e-c723facc6d99:20a77237-1d39-4e32-a8e5-d3b107b99e61\":{\"value\":\"Amount (g)\"},\"3eabbb67-f3ed-4eb5-b33e-c723facc6d99:473b7351-cfb5-4e7c-8324-a251477fb4e2\":{\"value\":\"Calories\"},\"3eabbb67-f3ed-4eb5-b33e-c723facc6d99:207a1bb7-951f-4e0e-90a4-dae8fc626087\":{\"value\":\"Protein (g)\"},\"3eabbb67-f3ed-4eb5-b33e-c723facc6d99:bf0fca92-3e8a-40cb-a199-d553fafc3696\":{\"value\":\"Notes\"},\"cf5292eb-ca2c-424d-996a-f14f4f8075a6:6b192255-273b-40d8-a141-bbf92cfd596f\":{\"value\":\"2026-11-28\"},\"cf5292eb-ca2c-424d-996a-f14f4f8075a6:d9560dce-6c75-46aa-86b0-037804aaa7d1\":{\"value\":\"Blueberry breakfast\"},\"cf5292eb-ca2c-424d-996a-f14f4f8075a6:20a77237-1d39-4e32-a8e5-d3b107b99e61\":{\"value\":310},\"cf5292eb-ca2c-424d-996a-f14f4f8075a6:473b7351-cfb5-4e7c-8324-a251477fb4e2\":{\"value\":371},\"cf5292eb-ca2c-424d-996a-f14f4f8075a6:207a1bb7-951f-4e0e-90a4-dae8fc626087\":{\"value\":23},\"cf5292eb-ca2c-424d-996a-f14f4f8075a6:bf0fca92-3e8a-40cb-a199-d553fafc3696\":{\"value\":\"Breakfast\"},\"6ef52cd3-b41b-4809-8bef-4e28a439b4c8:6b192255-273b-40d8-a141-bbf92cfd596f\":{\"value\":\"2026-11-28\"},\"6ef52cd3-b41b-4809-8bef-4e28a439b4c8:d9560dce-6c75-46aa-86b0-037804aaa7d1\":{\"value\":\"Lentil bowl\"},\"6ef52cd3-b41b-4809-8bef-4e28a439b4c8:20a77237-1d39-4e32-a8e5-d3b107b99e61\":{\"value\":210},\"6ef52cd3-b41b-4809-8bef-4e28a439b4c8:473b7351-cfb5-4e7c-8324-a251477fb4e2\":{\"value\":216},\"6ef52cd3-b41b-4809-8bef-4e28a439b4c8:207a1bb7-951f-4e0e-90a4-dae8fc626087\":{\"value\":17},\"6ef52cd3-b41b-4809-8bef-4e28a439b4c8:bf0fca92-3e8a-40cb-a199-d553fafc3696\":{\"value\":\"Lunch\"},\"721f89e8-d326-42fc-ba38-815370f8d1fb:6b192255-273b-40d8-a141-bbf92cfd596f\":{\"value\":\"2026-11-27\"},\"721f89e8-d326-42fc-ba38-815370f8d1fb:d9560dce-6c75-46aa-86b0-037804aaa7d1\":{\"value\":\"Salmon rice bowl\"},\"721f89e8-d326-42fc-ba38-815370f8d1fb:20a77237-1d39-4e32-a8e5-d3b107b99e61\":{\"value\":350},\"721f89e8-d326-42fc-ba38-815370f8d1fb:473b7351-cfb5-4e7c-8324-a251477fb4e2\":{\"value\":558},\"721f89e8-d326-42fc-ba38-815370f8d1fb:207a1bb7-951f-4e0e-90a4-dae8fc626087\":{\"value\":35},\"721f89e8-d326-42fc-ba38-815370f8d1fb:bf0fca92-3e8a-40cb-a199-d553fafc3696\":{\"value\":\"Dinner\"},\"56e55aaf-189a-4e7c-9873-659f0d922e0c:6b192255-273b-40d8-a141-bbf92cfd596f\":{\"value\":\"2026-11-27\"},\"56e55aaf-189a-4e7c-9873-659f0d922e0c:d9560dce-6c75-46aa-86b0-037804aaa7d1\":{\"value\":\"Greek yogurt\"},\"56e55aaf-189a-4e7c-9873-659f0d922e0c:20a77237-1d39-4e32-a8e5-d3b107b99e61\":{\"value\":170},\"56e55aaf-189a-4e7c-9873-659f0d922e0c:473b7351-cfb5-4e7c-8324-a251477fb4e2\":{\"value\":100},\"56e55aaf-189a-4e7c-9873-659f0d922e0c:207a1bb7-951f-4e0e-90a4-dae8fc626087\":{\"value\":17},\"56e55aaf-189a-4e7c-9873-659f0d922e0c:bf0fca92-3e8a-40cb-a199-d553fafc3696\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"be35d03c-0a1b-4ad4-81d3-76278190f0f5\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"333e75f6-647f-487f-8241-87962124485e\",\"label\":\"A\",\"width\":145},{\"id\":\"915aa4e3-f9ff-48de-ae90-7df9882ac4a2\",\"label\":\"B\",\"width\":145},{\"id\":\"87907174-89de-4e1e-971e-ca12d4e454dc\",\"label\":\"C\",\"width\":145},{\"id\":\"38766057-9067-4207-9407-f72baa50c797\",\"label\":\"D\",\"width\":145},{\"id\":\"5ad6f35c-d954-479c-bd44-b7691212b3e9\",\"label\":\"E\",\"width\":145},{\"id\":\"1de9fa08-f1eb-4656-ad5c-9f5cc74d8267\",\"label\":\"F\",\"width\":145},{\"id\":\"e725a9ed-42f9-470c-a332-59cc915486e4\",\"label\":\"G\",\"width\":145},{\"id\":\"320eabeb-c02a-459b-9eba-3af242f985d9\",\"label\":\"H\",\"width\":145},{\"id\":\"0dbdd38a-6433-4aa0-b0f4-f898146ba3d9\",\"label\":\"I\",\"width\":145},{\"id\":\"c4ef416a-0fdd-4ccb-8b66-6b6229bd9f51\",\"label\":\"J\",\"width\":145},{\"id\":\"a453508a-eeca-4169-8f52-823b8f1837ab\",\"label\":\"K\",\"width\":145},{\"id\":\"99ed7321-4c8c-4f96-b7d8-f7521d43f795\",\"label\":\"L\",\"width\":145},{\"id\":\"0ac4415b-175c-4647-a0ec-11063bccf2bf\",\"label\":\"M\",\"width\":145},{\"id\":\"2dd27fb3-affd-462d-9ab5-5f9fe8a1c19d\",\"label\":\"N\",\"width\":145},{\"id\":\"9f02f755-0e62-456e-b515-6168394adcee\",\"label\":\"O\",\"width\":145},{\"id\":\"e82a4aa2-4d7b-4624-991f-5e7589540d0a\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"7c194c4a-e548-422c-b61d-12b2e4f0bc32\"},{\"id\":\"f3af60fe-7bb3-403f-bef5-14a90235d911\"},{\"id\":\"bcd6f9a1-d839-4f4c-9223-758c0e6522a4\"},{\"id\":\"8302a4ee-fb74-408f-a79f-72d67d527d2f\"},{\"id\":\"7f52661f-122e-4d8d-9ee0-e597198ad13b\"},{\"id\":\"ffbff02a-b5d0-4919-b6c2-d1634a32a0b8\"},{\"id\":\"d2e74190-2130-45f2-a72d-b445341edf06\"},{\"id\":\"c239d47c-6e52-45d9-853b-4bbf72a7b120\"},{\"id\":\"f8bd70ea-f4e6-42e5-8047-c7d81630fd86\"},{\"id\":\"03c8dee6-65bc-4be3-add0-37151e1d4967\"},{\"id\":\"1d9a0fe1-8f3a-437a-b598-6c27a146a5c0\"},{\"id\":\"03005a03-c7a5-4415-9b1c-ba4030542c8f\"},{\"id\":\"10a96dca-4b55-4b02-8018-0b72cba796cd\"},{\"id\":\"7e79ef21-5c26-48f2-b263-829411ff09e9\"},{\"id\":\"eedfaeb4-871d-467a-97ef-2adc3ff6061e\"},{\"id\":\"59567db0-bc96-47fb-be43-76a773eed6f9\"},{\"id\":\"7f4a47dc-1679-47ba-924f-4ad3e9493343\"},{\"id\":\"7969a7fa-db09-4a27-bcde-af487f29c3fe\"},{\"id\":\"4cc90faf-43dd-4429-8a43-5d65e06be7c3\"},{\"id\":\"9af70a2f-0fd9-4c70-aba3-2f13e79c01de\"},{\"id\":\"3341340d-812c-4f5a-8708-6d6037626510\"},{\"id\":\"9749f08c-4ac9-4f31-a718-616ad408050e\"},{\"id\":\"b400ee9f-1601-4231-b6be-c623dc89384d\"},{\"id\":\"e0c87ca7-7999-4d4a-96d5-f3f7aa9497d5\"},{\"id\":\"b3a70c92-50e1-4c06-9880-a86499c7b8a7\"},{\"id\":\"91f07adc-26a9-4290-8e5b-869bba1a3088\"},{\"id\":\"afbefc29-a999-4dde-888c-4014c2d20b0c\"},{\"id\":\"0a9c6c8b-cf3a-4b3a-bb3f-ed0d6d23915e\"},{\"id\":\"3aa36153-4877-4102-a6eb-fd65217d2971\"},{\"id\":\"0af5cb87-1dff-4d92-991c-4da647536604\"},{\"id\":\"1e0dfa8f-0486-4b59-b75a-57fa10e71488\"},{\"id\":\"7467308e-b066-42b1-a200-f321fc61f90f\"},{\"id\":\"c9bea348-3a67-49a9-8239-068b764bfb19\"},{\"id\":\"eab18ddb-4320-495a-8e8c-148586671b10\"},{\"id\":\"9a95fb74-51c1-4a1c-9a68-79010a33b04f\"},{\"id\":\"4aee61a4-f26a-4f31-83b2-9218c4f66941\"},{\"id\":\"ae6f76c4-52f3-4575-857d-d074bcaa0d72\"},{\"id\":\"da5e156f-87f9-475b-9e77-1320bbe500d3\"},{\"id\":\"15d01963-36d3-4726-996a-e985a9dfcd91\"},{\"id\":\"c82e0db4-d1a2-4cc6-8534-4530a1acc80e\"},{\"id\":\"640bbd1c-ff5b-4e61-8e28-bb4ca4d52dbb\"},{\"id\":\"695c75e7-be18-4dee-84d8-f53e550a9969\"},{\"id\":\"7cc4a0a3-6c50-4b7f-b220-18cb3ffce568\"},{\"id\":\"c5aab9c1-e4ed-47e6-81b6-fce585c3ef9e\"},{\"id\":\"93965d5e-9356-4bda-af2f-9577e5e1ebb9\"},{\"id\":\"fbb68dc1-0fd0-43fb-b23c-029ff6749617\"},{\"id\":\"2ee70d6e-16eb-4db1-9785-325e6bbf4dda\"},{\"id\":\"c5021b88-9aa2-4195-8d9b-905062349e0d\"},{\"id\":\"8f035768-80ba-43b1-83f0-51c6f6c213b4\"},{\"id\":\"359e9649-997e-47a8-8833-e691cf0456dd\"},{\"id\":\"0426dfad-d31b-4111-bd81-7e87fd7efcc3\"},{\"id\":\"6e7caab9-361c-40ba-9f0e-fae7ebf5dad0\"},{\"id\":\"4dbc1dfa-6931-48d3-9d9a-2c6169715302\"},{\"id\":\"0d5dfbf9-43cf-443d-b011-4fc2dca328c9\"},{\"id\":\"75092bc9-e644-4b8a-b4f1-15125fe864c6\"},{\"id\":\"909a02f8-f38c-43d4-97da-66f690183d3f\"},{\"id\":\"5dced9c8-16a2-4bb5-9a0f-271d5add974d\"},{\"id\":\"0c8fee98-bbcb-463d-8092-197e9e4d17e2\"},{\"id\":\"55100658-fa6f-4299-8869-c9178de89b27\"},{\"id\":\"6768db78-6ac3-43f6-8d02-4c9f0c96f406\"},{\"id\":\"0f753ebf-4876-44f7-b445-0409e6e7e682\"},{\"id\":\"96c75b0d-192d-4708-a564-2e90aa36e624\"},{\"id\":\"ba2afc0f-fc25-450d-b70a-ae91625f779f\"},{\"id\":\"47a5e849-de75-4523-87e6-37d8010157b4\"},{\"id\":\"bff7ab5d-0e3b-4b50-9472-6a6e3869b06b\"},{\"id\":\"7f2e1282-7aef-437a-a4a3-eaedaaff3449\"},{\"id\":\"4037818d-cb5e-4899-bef9-11e01ce5f137\"},{\"id\":\"94d86e0f-1f28-4a39-92f8-b3c6ac08ff34\"},{\"id\":\"e919a4a1-1dde-4f3b-a830-9c6e0e900c50\"},{\"id\":\"e5bebc07-a800-4f8b-a6db-b14d456db78f\"},{\"id\":\"3a5597d9-5700-42df-8cc9-0ffc58d5f791\"},{\"id\":\"672ada46-975f-467b-add1-dba4361edc3f\"},{\"id\":\"787e4418-b49a-4128-89d4-be2c38ccd5b1\"},{\"id\":\"23fdda0b-e3c8-4610-b05a-7b29da647de7\"},{\"id\":\"bf8f0fab-4552-4708-86c4-dfc100156248\"},{\"id\":\"a0715ae2-cd82-4ff3-bea9-0800da052f22\"},{\"id\":\"1a2b9f7c-f1f5-4ac5-85ac-366091678ab2\"},{\"id\":\"ff4c3943-6d60-4f9d-bb96-71aaad27d518\"},{\"id\":\"b95b9cf1-4bfe-4284-bf16-f7fe9d0d7cca\"},{\"id\":\"9b10d54a-40dc-4b5a-8b3c-32160ae7fd58\"},{\"id\":\"2327d820-9668-4d21-bfd7-2a4e0a7ce0d6\"},{\"id\":\"3ab7fdfb-40dc-4072-ae58-763abe44a094\"},{\"id\":\"6e1db7f3-b00f-4093-97b7-7347695b1da3\"},{\"id\":\"3ec38428-4cca-4690-b2a6-4f1dacbac288\"},{\"id\":\"bbb32057-8e67-48df-a523-6d407f913e3e\"},{\"id\":\"28671a94-0631-45ca-a327-f61fe60ed02e\"},{\"id\":\"3c563d3f-311b-4035-90de-1a1cfef242a9\"},{\"id\":\"0c10b069-45d8-4b5f-bc0a-96d40bcfe39a\"},{\"id\":\"01705f90-96e2-43b1-b9e2-8defb00372e5\"},{\"id\":\"89c7d9d0-04d5-4429-9a1f-be01e6cfb0df\"},{\"id\":\"0c008150-195b-48b5-9083-619dbad7d7e1\"},{\"id\":\"36c0dd77-af6d-439c-b724-f7c5369a2603\"},{\"id\":\"5b37d942-2c08-4500-b20e-76bc0e48485a\"},{\"id\":\"f9d19d65-06fa-4f90-8362-8378e5386729\"},{\"id\":\"029d1d83-28ef-426d-a5c7-82090660bbcd\"},{\"id\":\"d4041930-286f-450c-bc0c-9c0447d8e293\"},{\"id\":\"23014564-e13e-47e4-ad1d-977054a2c452\"},{\"id\":\"f18c5f34-d9d0-4f1a-85a9-b1e357273d04\"},{\"id\":\"613199a3-0000-4c9a-b835-971216010b68\"},{\"id\":\"5cdf9053-7e21-4fd8-9439-96b83af21b5f\"}],\"cells\":{\"7c194c4a-e548-422c-b61d-12b2e4f0bc32:333e75f6-647f-487f-8241-87962124485e\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"bcd6f9a1-d839-4f4c-9223-758c0e6522a4:333e75f6-647f-487f-8241-87962124485e\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"7f52661f-122e-4d8d-9ee0-e597198ad13b:333e75f6-647f-487f-8241-87962124485e\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"586f4a3f-7864-47ff-85fb-76be21d9e2ee\",\"columns\":[\"31dabfc1-5152-43cd-8bf0-67e1476018db\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"97106eab-74fa-4959-a6a5-b2d2204c4392\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"1f2bc543-2423-4767-a14f-3d48b08bd0fa\",\"label\":\"A\",\"width\":145},{\"id\":\"53d7c8d1-961b-461f-9ee1-bfc9e6352d31\",\"label\":\"B\",\"width\":145},{\"id\":\"cc215cfa-c904-4ba2-aca5-11daaa20e766\",\"label\":\"C\",\"width\":145},{\"id\":\"84fe3870-c0dd-4aef-afd8-5dbc8f5d30fe\",\"label\":\"D\",\"width\":145},{\"id\":\"cbac510f-f666-4d71-801c-cb4df7ede433\",\"label\":\"E\",\"width\":145},{\"id\":\"bc7e825f-0cb2-417d-a3ec-6a01f8fe605c\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"33cb53bc-b446-4cbe-9ee2-175774f69085\"},{\"id\":\"f4516745-84a8-43c0-adf2-d1eb1e91b997\"},{\"id\":\"2749b5aa-b56b-4fcd-9165-2cdd75c87dc5\"},{\"id\":\"d6f746b2-49b1-4da4-9306-1c0543476543\"},{\"id\":\"25a6d3f3-db01-4e21-a52b-eb05944a7fb8\"},{\"id\":\"a9bf7215-9df9-4a15-b3ce-ec8b751d52e2\"},{\"id\":\"e6fa2a9c-1326-46dd-9b72-c38fc194bdd7\"},{\"id\":\"ae740b2b-7213-4a73-8646-de39d3a1d45e\"},{\"id\":\"ac433981-0235-40bf-af8a-c3081cba628e\"},{\"id\":\"55d11248-ce4b-45e1-be1e-fdcbbb61434c\"},{\"id\":\"101ac55e-1eff-45bd-a2df-21c74129cf20\"},{\"id\":\"0b3287f1-9f97-4d73-bd8f-8acbaa4f3b54\"},{\"id\":\"a49d2863-897e-43dc-bd2c-7a3a2bf4a0cd\"},{\"id\":\"b75032f5-edbc-4148-a7d2-40bcc1edbf5c\"},{\"id\":\"4a1a12df-5449-4ff9-ab56-b0de2c55a1ce\"},{\"id\":\"c9666321-4566-4c1f-a45c-ecf20bb73484\"},{\"id\":\"ad140c6a-1e98-46fd-9f0c-7cc66ae21785\"},{\"id\":\"c6100916-6b74-4f09-835c-596581493ecf\"},{\"id\":\"50d5b17b-3386-48fb-a894-b362cdfec954\"},{\"id\":\"b685c8e6-7df8-4550-92be-bdf9799994a8\"}],\"cells\":{\"33cb53bc-b446-4cbe-9ee2-175774f69085:1f2bc543-2423-4767-a14f-3d48b08bd0fa\":{\"value\":\"Unit\"},\"33cb53bc-b446-4cbe-9ee2-175774f69085:53d7c8d1-961b-461f-9ee1-bfc9e6352d31\":{\"value\":\"Grams\"},\"f4516745-84a8-43c0-adf2-d1eb1e91b997:1f2bc543-2423-4767-a14f-3d48b08bd0fa\":{\"value\":\"g\"},\"f4516745-84a8-43c0-adf2-d1eb1e91b997:53d7c8d1-961b-461f-9ee1-bfc9e6352d31\":{\"value\":1},\"2749b5aa-b56b-4fcd-9165-2cdd75c87dc5:1f2bc543-2423-4767-a14f-3d48b08bd0fa\":{\"value\":\"tbsp\"},\"2749b5aa-b56b-4fcd-9165-2cdd75c87dc5:53d7c8d1-961b-461f-9ee1-bfc9e6352d31\":{\"value\":14},\"d6f746b2-49b1-4da4-9306-1c0543476543:1f2bc543-2423-4767-a14f-3d48b08bd0fa\":{\"value\":\"cup\"},\"d6f746b2-49b1-4da4-9306-1c0543476543:53d7c8d1-961b-461f-9ee1-bfc9e6352d31\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"383526af-e27e-45f3-abeb-e2ddd0e7b74b\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"d1287698-2c42-40f8-a581-3b581a715bce\",\"label\":\"A\",\"width\":145},{\"id\":\"53a589cf-35d1-444b-99e9-9088299aabf2\",\"label\":\"B\",\"width\":145},{\"id\":\"2d11466b-f7e6-4e20-80d3-240c3098468c\",\"label\":\"C\",\"width\":145},{\"id\":\"e55341cb-20b0-46eb-a662-38a8bc68197b\",\"label\":\"D\",\"width\":145},{\"id\":\"e602d1ed-57a3-4309-a7a1-db5eeb779782\",\"label\":\"E\",\"width\":145},{\"id\":\"0372f45c-3538-4656-b5fa-1c6c081d5bc8\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"892bf1b5-3c4b-4c86-bfd2-321859809637\"},{\"id\":\"6c1138c7-a75f-48e6-af7f-0247121c167d\"},{\"id\":\"01f0dcf7-3bf5-4b76-b71d-e05f4a0ecdc8\"},{\"id\":\"3e445fbd-d7d8-4367-8373-8f7829741475\"},{\"id\":\"562c2979-ed73-4095-81ca-9e9c647125fe\"},{\"id\":\"447fb243-f750-4941-93ef-76c36a996574\"},{\"id\":\"800670f2-4581-4827-a132-f1e3b258b5c8\"},{\"id\":\"d207d306-ff37-434c-867f-6ac6e1950336\"},{\"id\":\"5207e467-d017-4cd0-a35b-342694572557\"},{\"id\":\"94cce583-b1c6-4f06-91e8-e430679a8c1d\"},{\"id\":\"e2e3fd9c-88fb-4c70-97a0-fe1e257b260a\"},{\"id\":\"7f075bdf-7169-4ff0-8b78-4a20f4ec3569\"},{\"id\":\"b4e48b3f-ede8-486a-a1ad-80c981276da7\"},{\"id\":\"ab0cf85f-0205-41ff-b14d-2cc812f42e66\"},{\"id\":\"c2a7f2da-3ca0-4d7a-a416-802baf9349b7\"},{\"id\":\"94f4e4ee-5686-4ccd-8a3e-fcf367bbd7e7\"},{\"id\":\"00c03725-f185-42c2-a1ad-12367151ef1b\"},{\"id\":\"f5ac889b-bede-416c-a73f-64a56e15ba81\"},{\"id\":\"dc5d9997-6285-4b54-965f-8536257a6a66\"},{\"id\":\"c225e018-7b11-47ff-a1fd-94447bf77e23\"}],\"cells\":{\"892bf1b5-3c4b-4c86-bfd2-321859809637:d1287698-2c42-40f8-a581-3b581a715bce\":{\"value\":\"Group\"},\"892bf1b5-3c4b-4c86-bfd2-321859809637:53a589cf-35d1-444b-99e9-9088299aabf2\":{\"value\":\"Example\"},\"6c1138c7-a75f-48e6-af7f-0247121c167d:d1287698-2c42-40f8-a581-3b581a715bce\":{\"value\":\"Grains\"},\"6c1138c7-a75f-48e6-af7f-0247121c167d:53a589cf-35d1-444b-99e9-9088299aabf2\":{\"value\":\"Rolled oats\"},\"01f0dcf7-3bf5-4b76-b71d-e05f4a0ecdc8:d1287698-2c42-40f8-a581-3b581a715bce\":{\"value\":\"Protein\"},\"01f0dcf7-3bf5-4b76-b71d-e05f4a0ecdc8:53a589cf-35d1-444b-99e9-9088299aabf2\":{\"value\":\"Tofu\"},\"3e445fbd-d7d8-4367-8373-8f7829741475:d1287698-2c42-40f8-a581-3b581a715bce\":{\"value\":\"Vegetables\"},\"3e445fbd-d7d8-4367-8373-8f7829741475:53a589cf-35d1-444b-99e9-9088299aabf2\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"50276cc3-d7b5-4d5f-9618-1918431cbb6d\",\"name\":\"Ingredients\",\"sheet\":\"9ef7b2f7-a359-4d81-b8ab-560a9cb43299\",\"header\":\"06abdea7-a0e9-4cf4-bb16-a3aa5c925b87\",\"columns\":[{\"id\":\"171e8e7e-70aa-4c4e-839b-a783bbbf0065\",\"name\":\"Ingredient\",\"column\":\"dbbd826f-43be-4040-9d8e-082665669b3b\"},{\"id\":\"1bf71c6a-a62c-4a11-bf40-15a2b5267bdb\",\"name\":\"Serving (g)\",\"column\":\"384f70fa-e0e6-4afb-9a5c-28225074b3a1\"},{\"id\":\"7a8b888c-725c-493d-be27-f4cba63aa02f\",\"name\":\"Calories (kcal)\",\"column\":\"2e6da35f-2bb5-4b5c-806f-e38b9ce0d19b\"},{\"id\":\"4ef2b4ac-2552-423f-996d-1ba0d3254a50\",\"name\":\"Protein (g)\",\"column\":\"7d03db23-29a3-4b8f-be81-c2bff2e8888d\"},{\"id\":\"6317ccd0-d143-4a18-a420-f5025a1be3f3\",\"name\":\"Conversion Unit\",\"column\":\"49415d7c-419f-4aa3-b03e-04045f0226dd\"},{\"id\":\"c304e143-7723-4086-ab5c-1bd5c6d4f581\",\"name\":\"Calories per g\",\"column\":\"3f992306-0404-4c52-bfa2-25659df552f8\"}],\"rows\":[\"7b89eece-e814-475a-80ab-10c5d5d88c86\",\"f41c076e-201e-49a0-a089-3a72bfdfe257\",\"601c1384-12dd-4195-9c20-7fd824d31266\",\"772a1c48-c4e5-4561-9e52-3a1137588cab\",\"f9a2141f-a0cf-427c-a046-12d3f4101f61\",\"afe7bdf3-bb5e-4234-bba2-654e319bc771\",\"7b79d3ce-d124-4c31-a46f-554c21ed4e32\",\"7f0a336c-b00e-4ba3-9246-bd1dabf2e506\",\"68c0895d-703c-42ee-86c0-226082388425\",\"8d404425-cb99-4432-a9ce-670e052e83f9\",\"c7e2f3ff-d741-400a-9d66-942f918b9506\",\"d21cb767-8f0f-48f1-842e-11c8ea4e1d2d\"]},{\"id\":\"984e955f-e151-4efe-9bee-ca03f60f7a60\",\"name\":\"Meals\",\"sheet\":\"71feb642-9632-4ed6-b926-fe1de55873af\",\"header\":\"29522420-382e-4dcb-8392-c6ef87a53788\",\"columns\":[{\"id\":\"0828f70d-faba-407d-8e01-e4f0071139e0\",\"name\":\"Meal\",\"column\":\"41862e2d-4115-4968-b241-3c9a46e6c0cb\"},{\"id\":\"1106da65-a84b-4a81-b19a-03e892402ec9\",\"name\":\"Ingredient\",\"column\":\"c043a95f-683d-4b3d-a175-0b790e67e564\"},{\"id\":\"c6ab51b7-fd60-4609-8e7a-15f1159f3d0a\",\"name\":\"Amount (g)\",\"column\":\"f11d32a2-1e61-4c02-bb42-3f44390c553f\"},{\"id\":\"e7966f75-3eff-4e27-bece-7698bbcbf4f6\",\"name\":\"Calories\",\"column\":\"65622593-d3fa-4887-b762-248faa6562c6\"},{\"id\":\"d430720f-f67c-403d-817b-bd07aa559a41\",\"name\":\"Notes\",\"column\":\"4774994c-93f8-4940-b22b-fb23b6fd77ed\"}],\"rows\":[\"5ebdcac3-51d6-4448-8b14-461bd683d62a\",\"878cefc9-414a-43d6-9471-271c113a4173\",\"b0f9f1fd-f630-4666-876b-bfb8e84c1af4\",\"234dd2d4-0924-4106-a67b-fda508583dde\",\"aa9b7786-e536-4b4d-9abd-b2399f779063\",\"9a61d89f-5378-42ae-9986-1de5796b9089\"]},{\"id\":\"93fee7af-347c-4e05-8df1-47e715d3497b\",\"name\":\"Master\",\"sheet\":\"856a97db-72b2-4d8b-8f03-9ae336a945f4\",\"header\":\"3eabbb67-f3ed-4eb5-b33e-c723facc6d99\",\"columns\":[{\"id\":\"c0db35de-df82-4b51-8357-47f6dc14f0ce\",\"name\":\"Date\",\"column\":\"6b192255-273b-40d8-a141-bbf92cfd596f\"},{\"id\":\"36f77231-1cd4-4116-9fc6-aff3cfa4ddc1\",\"name\":\"Food\",\"column\":\"d9560dce-6c75-46aa-86b0-037804aaa7d1\"},{\"id\":\"510931b7-16a7-4c29-b080-2cbfbb72b818\",\"name\":\"Amount (g)\",\"column\":\"20a77237-1d39-4e32-a8e5-d3b107b99e61\"},{\"id\":\"d99f6cb0-2a52-459e-80bd-3f57cc943bba\",\"name\":\"Calories\",\"column\":\"473b7351-cfb5-4e7c-8324-a251477fb4e2\"},{\"id\":\"fceb5a26-449d-4b1d-8d8b-b2f71a7ec59e\",\"name\":\"Protein (g)\",\"column\":\"207a1bb7-951f-4e0e-90a4-dae8fc626087\"},{\"id\":\"9a9de014-b5ce-4e77-997f-f9bcafc3014d\",\"name\":\"Notes\",\"column\":\"bf0fca92-3e8a-40cb-a199-d553fafc3696\"}],\"rows\":[\"cf5292eb-ca2c-424d-996a-f14f4f8075a6\",\"6ef52cd3-b41b-4809-8bef-4e28a439b4c8\",\"721f89e8-d326-42fc-ba38-815370f8d1fb\",\"56e55aaf-189a-4e7c-9873-659f0d922e0c\"]},{\"id\":\"e717d341-bba8-4ff3-903c-fbf6c5060f85\",\"name\":\"Units\",\"sheet\":\"97106eab-74fa-4959-a6a5-b2d2204c4392\",\"header\":\"33cb53bc-b446-4cbe-9ee2-175774f69085\",\"columns\":[{\"id\":\"c1ecc92c-d2c1-4032-a795-0d549ad749c0\",\"name\":\"Unit\",\"column\":\"1f2bc543-2423-4767-a14f-3d48b08bd0fa\"},{\"id\":\"c68ba906-a027-4b39-a7cb-de9caa731bbd\",\"name\":\"Grams\",\"column\":\"53d7c8d1-961b-461f-9ee1-bfc9e6352d31\"}],\"rows\":[\"f4516745-84a8-43c0-adf2-d1eb1e91b997\",\"2749b5aa-b56b-4fcd-9165-2cdd75c87dc5\",\"d6f746b2-49b1-4da4-9306-1c0543476543\"]},{\"id\":\"4ed2bbc1-e1b9-47c8-af0a-00d700aa418b\",\"name\":\"FoodGroups\",\"sheet\":\"383526af-e27e-45f3-abeb-e2ddd0e7b74b\",\"header\":\"892bf1b5-3c4b-4c86-bfd2-321859809637\",\"columns\":[{\"id\":\"4d0b1cb8-2c44-42e4-945e-a8b2309bcd32\",\"name\":\"Group\",\"column\":\"d1287698-2c42-40f8-a581-3b581a715bce\"},{\"id\":\"d3143d59-c092-4644-aa9d-03b50b73d99a\",\"name\":\"Example\",\"column\":\"53a589cf-35d1-444b-99e9-9088299aabf2\"}],\"rows\":[\"6c1138c7-a75f-48e6-af7f-0247121c167d\",\"01f0dcf7-3bf5-4b76-b71d-e05f4a0ecdc8\",\"3e445fbd-d7d8-4367-8373-8f7829741475\"]}],\"names\":[],\"pickerSources\":{}}"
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
              - gridcell [ref=e515]
              - gridcell [ref=e516]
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
            - row [ref=e527]:
              - rowheader "15 Move row 15 Insert row after 15 Resize row 15" [ref=e528] [cursor=pointer]:
                - generic [ref=e529]: "15"
                - button "Move row 15"
                - button "Insert row after 15" [ref=e530]: +
                - button "Resize row 15" [ref=e531]
              - gridcell [ref=e532]
              - gridcell [ref=e533]
              - gridcell [ref=e534]
              - gridcell [ref=e535]
              - gridcell [ref=e536]
              - gridcell [ref=e537]
              - gridcell [ref=e538]
              - gridcell [ref=e539]
              - gridcell [ref=e540]
              - gridcell [ref=e541]
              - gridcell [ref=e542]
              - gridcell [ref=e543]
            - row [ref=e544]:
              - rowheader "16 Move row 16 Insert row after 16 Resize row 16" [ref=e545] [cursor=pointer]:
                - generic [ref=e546]: "16"
                - button "Move row 16"
                - button "Insert row after 16" [ref=e547]: +
                - button "Resize row 16" [ref=e548]
              - gridcell [ref=e549]
              - gridcell [ref=e550]
              - gridcell [ref=e551]
              - gridcell [ref=e552]
              - gridcell [ref=e553]
              - gridcell [ref=e554]
              - gridcell [ref=e555]
              - gridcell [ref=e556]
              - gridcell [ref=e557]
              - gridcell [ref=e558]
              - gridcell [ref=e559]
              - gridcell [ref=e560]
            - row [ref=e561]:
              - rowheader "17 Move row 17 Insert row after 17 Resize row 17" [ref=e562] [cursor=pointer]:
                - generic [ref=e563]: "17"
                - button "Move row 17"
                - button "Insert row after 17" [ref=e564]: +
                - button "Resize row 17" [ref=e565]
              - gridcell [ref=e566]
              - gridcell [ref=e567]
              - gridcell [ref=e568]
              - gridcell [ref=e569]
              - gridcell [ref=e570]
              - gridcell [ref=e571]
              - gridcell [ref=e572]
              - gridcell [ref=e573]
              - gridcell [ref=e574]
              - gridcell [ref=e575]
              - gridcell [ref=e576]
              - gridcell [ref=e577]
            - row [ref=e578]:
              - rowheader "18 Move row 18 Insert row after 18 Resize row 18" [ref=e579] [cursor=pointer]:
                - generic [ref=e580]: "18"
                - button "Move row 18"
                - button "Insert row after 18" [ref=e581]: +
                - button "Resize row 18" [ref=e582]
              - gridcell [ref=e583]
              - gridcell [ref=e584]
              - gridcell [ref=e585]
              - gridcell [ref=e586]
              - gridcell [ref=e587]
              - gridcell [ref=e588]
              - gridcell [ref=e589]
              - gridcell [ref=e590]
              - gridcell [ref=e591]
              - gridcell [ref=e592]
              - gridcell [ref=e593]
              - gridcell [ref=e594]
            - row [ref=e595]:
              - rowheader "19 Move row 19 Insert row after 19 Resize row 19" [ref=e596] [cursor=pointer]:
                - generic [ref=e597]: "19"
                - button "Move row 19"
                - button "Insert row after 19" [ref=e598]: +
                - button "Resize row 19" [ref=e599]
              - gridcell [ref=e600]
              - gridcell [ref=e601]
              - gridcell [ref=e602]
              - gridcell [ref=e603]
              - gridcell [ref=e604]
              - gridcell [ref=e605]
              - gridcell [ref=e606]
              - gridcell [ref=e607]
              - gridcell [ref=e608]
              - gridcell [ref=e609]
              - gridcell [ref=e610]
              - gridcell [ref=e611]
            - row [ref=e612]:
              - rowheader "20 Move row 20 Insert row after 20 Resize row 20" [ref=e613] [cursor=pointer]:
                - generic [ref=e614]: "20"
                - button "Move row 20"
                - button "Insert row after 20" [ref=e615]: +
                - button "Resize row 20" [ref=e616]
              - gridcell [ref=e617]
              - gridcell [ref=e618]
              - gridcell [ref=e619]
              - gridcell [ref=e620]
              - gridcell [ref=e621]
              - gridcell [ref=e622]
              - gridcell [ref=e623]
              - gridcell [ref=e624]
              - gridcell [ref=e625]
              - gridcell [ref=e626]
              - gridcell [ref=e627]
              - gridcell [ref=e628]
            - row [ref=e629]:
              - rowheader "21 Move row 21 Insert row after 21 Resize row 21" [ref=e630] [cursor=pointer]:
                - generic [ref=e631]: "21"
                - button "Move row 21"
                - button "Insert row after 21" [ref=e632]: +
                - button "Resize row 21" [ref=e633]
              - gridcell [ref=e634]
              - gridcell [ref=e635]
              - gridcell [ref=e636]
              - gridcell [ref=e637]
              - gridcell [ref=e638]
              - gridcell [ref=e639]
              - gridcell [ref=e640]
              - gridcell [ref=e641]
              - gridcell [ref=e642]
              - gridcell [ref=e643]
              - gridcell [ref=e644]
              - gridcell [ref=e645]
            - row [ref=e646]:
              - rowheader "22 Move row 22 Insert row after 22 Resize row 22" [ref=e647] [cursor=pointer]:
                - generic [ref=e648]: "22"
                - button "Move row 22"
                - button "Insert row after 22" [ref=e649]: +
                - button "Resize row 22" [ref=e650]
              - gridcell [ref=e651]
              - gridcell [ref=e652]
              - gridcell [ref=e653]
              - gridcell [ref=e654]
              - gridcell [ref=e655]
              - gridcell [ref=e656]
              - gridcell [ref=e657]
              - gridcell [ref=e658]
              - gridcell [ref=e659]
              - gridcell [ref=e660]
              - gridcell [ref=e661]
              - gridcell [ref=e662]
            - row [ref=e663]:
              - rowheader "23 Move row 23 Insert row after 23 Resize row 23" [ref=e664] [cursor=pointer]:
                - generic [ref=e665]: "23"
                - button "Move row 23"
                - button "Insert row after 23" [ref=e666]: +
                - button "Resize row 23" [ref=e667]
              - gridcell [ref=e668]
              - gridcell [ref=e669]
              - gridcell [ref=e670]
              - gridcell [ref=e671]
              - gridcell [ref=e672]
              - gridcell [ref=e673]
              - gridcell [ref=e674]
              - gridcell [ref=e675]
              - gridcell [ref=e676]
              - gridcell [ref=e677]
              - gridcell [ref=e678]
              - gridcell [ref=e679]
            - row [ref=e680]:
              - rowheader "24 Move row 24 Insert row after 24 Resize row 24" [ref=e681] [cursor=pointer]:
                - generic [ref=e682]: "24"
                - button "Move row 24"
                - button "Insert row after 24" [ref=e683]: +
                - button "Resize row 24" [ref=e684]
              - gridcell [ref=e685]
              - gridcell [ref=e686]
              - gridcell [ref=e687]
              - gridcell [ref=e688]
              - gridcell [ref=e689]
              - gridcell [ref=e690]
              - gridcell [ref=e691]
              - gridcell [ref=e692]
              - gridcell [ref=e693]
              - gridcell [ref=e694]
              - gridcell [ref=e695]
              - gridcell [ref=e696]
            - row [aria-hidden]:
              - gridcell
        - generic:
          - generic "Sticky table headers"
      - generic [ref=e697]:
        - generic [ref=e698]:
          - button "1 cells" [ref=e699] [cursor=pointer]
          - generic [ref=e700]: Sheet selection
        - generic [ref=e701]:
          - button "One page" [ref=e702] [cursor=pointer]
          - button "Jump to top" [ref=e707] [cursor=pointer]: Top
          - button "Bottom" [ref=e710] [cursor=pointer]
          - button "Previous rows" [disabled] [ref=e713]
          - spinbutton "Jump to row" [ref=e716]: "1"
          - generic [ref=e717]: / 80
          - button "Next rows" [ref=e718] [cursor=pointer]
    - contentinfo "Workbook sheets" [ref=e721]:
      - generic [ref=e722]:
        - button "Ingredients" [ref=e723] [cursor=pointer]
        - button "Meals" [ref=e724] [cursor=pointer]
        - button "Master" [ref=e725] [cursor=pointer]
        - button "Notebook" [ref=e726] [cursor=pointer]
        - button "Units" [ref=e727] [cursor=pointer]
        - button "Food groups" [ref=e728] [cursor=pointer]
        - button "Add sheet" [ref=e729] [cursor=pointer]
      - button "Sheet settings" [ref=e733] [cursor=pointer]
      - button "Open DD" [ref=e736] [cursor=pointer]
  - dialog "Action not completed" [ref=e740]:
    - generic [ref=e741]:
      - button "Back to hub" [ref=e742] [cursor=pointer]
      - heading "Action not completed" [active] [level=1] [ref=e745]
      - button "Return to app" [ref=e746] [cursor=pointer]
    - main [ref=e749]:
      - generic [ref=e750]:
        - text: PROPOSED EXPERIENCE
        - generic [ref=e751]: Synthetic demo
      - alert [ref=e752]: Synthetic preservation failure
      - paragraph [ref=e753]: No success receipt was recorded. No production data was accessed or changed.
    - button "Return and retry" [ref=e755] [cursor=pointer]
```

# Test source

```ts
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
  555 |   expect(next.history).toHaveLength(old.history.length+1);expect(next.history[0].book).toEqual(before);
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
> 585 |   expect(await savedBook(page)).toBe(before);expect((await state(page)).history).toHaveLength(count);
      |                                 ^ Error: expect(received).toBe(expected) // Object.is equality
  586 |   await modal(page).locator('[data-do=retry]').click();
  587 |   await modal(page).locator('[data-do=apply]').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  588 |   await expect(modal(page).getByRole('heading',{name:action==='import'?'Synthetic import applied':'Backups & recovery',exact:true})).toBeVisible();
  589 |   expect((await state(page)).history).toHaveLength(count+1);expect(await savedBook(page)).not.toBe(before);
  590 | });
  591 | 
```
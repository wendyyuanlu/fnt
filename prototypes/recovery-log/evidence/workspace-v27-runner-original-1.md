# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: recovery-workspace.spec.ts >> import preservation failure blocks replacement and retry does not duplicate application
- Location: tests\browser\recovery-workspace.spec.ts:575:50

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "{\"schema\":1,\"id\":\"971c5f04-f81b-4a18-a494-c15183c50846\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"9c7a858b-a8e7-42d1-ab85-d581af1c718a\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"05284a54-d640-4670-a385-65b0b056e551\",\"label\":\"A\",\"width\":145},{\"id\":\"dbf060d9-ca14-41ab-8c82-bea7c23f0a59\",\"label\":\"B\",\"width\":145},{\"id\":\"313ea9f3-8398-4eb7-acc9-f002f4886adf\",\"label\":\"C\",\"width\":145},{\"id\":\"4d2f567e-2011-4bd6-a7df-f195aff97ace\",\"label\":\"D\",\"width\":145},{\"id\":\"45de532a-c737-47ae-ba51-661658a7ceb0\",\"label\":\"E\",\"width\":145},{\"id\":\"dd07c285-601e-470e-be7a-65a8afc4c826\",\"label\":\"F\",\"width\":145},{\"id\":\"f56da58c-00dc-49ce-9e44-7397c11f4579\",\"label\":\"G\",\"width\":145},{\"id\":\"e1818182-6e11-4413-a9d2-8c9312a17c1f\",\"label\":\"H\",\"width\":145},{\"id\":\"cf2799f7-aac3-497e-a363-70a18b4c626a\",\"label\":\"I\",\"width\":145},{\"id\":\"174ecf47-05e2-41ff-a1ba-135b43d45695\",\"label\":\"J\",\"width\":145},{\"id\":\"35b5d5a5-f9ed-4361-bd21-6a7a4a9bfd7b\",\"label\":\"K\",\"width\":145},{\"id\":\"8d5d57bb-ae1d-4b81-83a0-af49bef3249a\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"cbd4310e-b345-44d7-887c-3cafd2c119a6\"},{\"id\":\"7bc2f08c-ab29-4e08-af21-eab8105e9d99\"},{\"id\":\"743ab22f-a73b-45f8-a74d-231aff7dc885\"},{\"id\":\"1f2d42b1-17aa-4e38-aee9-b3e98873341a\"},{\"id\":\"7eb96839-9643-4601-9c97-f6e51737d40f\"},{\"id\":\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54\"},{\"id\":\"811a272e-fb34-4c8f-b1ac-751204513f8e\"},{\"id\":\"70437052-175f-439a-a1e2-a99f667b519c\"},{\"id\":\"b63dc146-ae6e-4724-9a69-e395f6631c18\"},{\"id\":\"6b736af4-78f6-437e-a56a-5204126bbb25\"},{\"id\":\"417cd8ce-5f63-434b-9587-e8d7dca4150d\"},{\"id\":\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487\"},{\"id\":\"278d2b7d-ac0e-41d9-a419-51ef08004d0d\"},{\"id\":\"5e752a25-10ba-451d-81c9-d253a7e46cc5\"},{\"id\":\"36be3c33-d971-48d7-8af7-07729bcf6c23\"},{\"id\":\"68c3d815-949c-4f56-a9dd-ba4cfce687b0\"},{\"id\":\"6e730560-0827-4a62-ae3c-a099f4612296\"},{\"id\":\"de78d36f-25aa-45ee-b04f-e91dbfd9f52c\"},{\"id\":\"23613465-5532-4145-8da9-87a5e7b24896\"},{\"id\":\"c9fb0913-7474-45ea-93de-d2effbd876f6\"},{\"id\":\"372349b0-dd08-491b-9401-65918a5f8042\"},{\"id\":\"35c047ed-9024-4469-a30a-19131c1478c7\"},{\"id\":\"2e1cf06b-100a-4506-a44a-7d86ea51c7fb\"},{\"id\":\"c0c7fa5f-20cc-4422-a282-1f0e2f2de9fd\"},{\"id\":\"83ab1122-90e4-4c30-a27c-bc3942a58e95\"},{\"id\":\"a9716d5f-63e8-4c5a-9d4d-46e0a8c7d110\"},{\"id\":\"715559ae-abac-4800-8ef5-131b3e9225d2\"},{\"id\":\"12072b12-da9d-4717-8d65-9c35c35e1172\"},{\"id\":\"13c4fc7b-1107-46ff-98fa-7e37a73e32a2\"},{\"id\":\"5c95fa00-a837-474c-b84e-ad18c875a771\"},{\"id\":\"1186a5ce-3a03-4c2d-a7ba-b74695e6e6be\"},{\"id\":\"22a1d2bf-69a6-4231-b5d8-349b95784fa5\"},{\"id\":\"b625030c-2912-450a-96af-ef9c53626dd7\"},{\"id\":\"ba27c4af-291c-45b2-8cda-b2e92186e0de\"},{\"id\":\"aa850a71-42ea-48d6-af8d-10231ae08609\"},{\"id\":\"5f505464-819a-4938-ae79-8b986c0160c8\"},{\"id\":\"4a44306d-cb55-4e8b-851b-1b8791ac8b84\"},{\"id\":\"03a4aab5-9cc6-48eb-8ce9-9e21c800ec02\"},{\"id\":\"54e2dba0-d9e1-4708-ac3a-0882578543ff\"},{\"id\":\"c4cd92a8-5a5b-44ff-b35f-3c4358bc08d1\"},{\"id\":\"0a634589-adff-4b20-9652-039bdcdeffa1\"},{\"id\":\"9552a24e-c68d-43f4-bf9f-6e8c8cf28783\"},{\"id\":\"5e051143-db3f-4f36-a25d-3f165360ab21\"},{\"id\":\"06bb0f1f-790b-4733-a63b-d153cf52464b\"},{\"id\":\"8f3368a8-97bc-4e9a-85b9-af47965c0d39\"},{\"id\":\"2e88ccb7-4124-487f-a914-6073e663195d\"},{\"id\":\"61cb34e1-a842-4eb8-9e39-29315f6f0258\"},{\"id\":\"605aa678-9f25-4988-8f97-7fd2ec4539e0\"},{\"id\":\"a57619b1-6830-4b3e-87cd-f832308e4d36\"},{\"id\":\"aa629207-469e-4779-adcb-da3dfd7a25ba\"},{\"id\":\"9e694e37-3510-4afa-85b8-0d722130b148\"},{\"id\":\"1a052509-f149-4486-87c0-8da9c74c1d5b\"},{\"id\":\"edc46335-b851-4745-9115-69562708b5c3\"},{\"id\":\"b0550cf3-5b85-4181-9ffe-49f3d41a065d\"},{\"id\":\"aa3547b3-ae09-4079-b589-81597ce0db39\"},{\"id\":\"ba48b640-4649-429a-bfbf-64ee15f3629a\"},{\"id\":\"0e237e7d-62b4-4540-bfbd-3000ce583314\"},{\"id\":\"87cb82e1-8cc7-4530-ba13-b1e0c9d76383\"},{\"id\":\"00f65183-45ea-4faa-bc6f-068594c307b9\"},{\"id\":\"e06cf181-7922-4e1e-96e9-aa60b39a97c0\"},{\"id\":\"d274e9c3-7b6d-410e-8493-d10b3a3879aa\"},{\"id\":\"3af4cc72-2a14-4ad1-8992-0961a0c3e85f\"},{\"id\":\"bb059794-b751-444b-8db9-1d1fc8640ca0\"},{\"id\":\"5681ad44-8405-41f7-b2d3-9879ee099a2c\"},{\"id\":\"6628e97a-bf9f-4db9-9db5-934fb83e282b\"},{\"id\":\"94a85e26-53af-4504-b67a-165af3a92a9d\"},{\"id\":\"35dd1849-b730-477f-adb8-5d62e3a19644\"},{\"id\":\"464ebf2f-7e52-4ec9-8464-e9c41a3b2d9c\"},{\"id\":\"40257953-50fb-4cfd-af6f-4aa6bad73151\"},{\"id\":\"994fe147-1af4-4cd3-8b7d-1f9278db71d3\"},{\"id\":\"1c13adef-a23c-4a27-98a7-f0059057d3cc\"},{\"id\":\"47312efb-0002-43c4-962e-03f0483ff9f2\"},{\"id\":\"844fee52-72b2-4e7b-a190-912a4e5cd6d8\"},{\"id\":\"9ae6d23b-f632-475d-9667-9a2e618a7e00\"},{\"id\":\"9c08005a-bad2-47bb-b288-67f94263efd5\"},{\"id\":\"88919208-8030-4c32-aab6-47d94f157015\"},{\"id\":\"f966fdae-0a61-4ec8-8f9f-05c8b6f060ec\"},{\"id\":\"1567d22f-0b0e-4ef6-a6fe-b0a439f78da3\"},{\"id\":\"52b84a2e-1ed3-45e4-89e4-4d2e65d5da3f\"},{\"id\":\"999a601e-4c16-4f63-be8b-ee6ebf4fdf7c\"}],\"cells\":{\"cbd4310e-b345-44d7-887c-3cafd2c119a6:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Ingredient\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":\"Serving (g)\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":\"Calories (kcal)\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":\"Protein (g)\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"Conversion Unit\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"value\":\"Calories per g\"},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Rolled oats\"},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":40},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":150},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":5},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"cup\"},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"743ab22f-a73b-45f8-a74d-231aff7dc885:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Greek yogurt\"},\"743ab22f-a73b-45f8-a74d-231aff7dc885:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":170},\"743ab22f-a73b-45f8-a74d-231aff7dc885:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":100},\"743ab22f-a73b-45f8-a74d-231aff7dc885:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":17},\"743ab22f-a73b-45f8-a74d-231aff7dc885:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"tub\"},\"743ab22f-a73b-45f8-a74d-231aff7dc885:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Blueberries\"},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":57},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":0.7},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"7eb96839-9643-4601-9c97-f6e51737d40f:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Red lentils\"},\"7eb96839-9643-4601-9c97-f6e51737d40f:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"7eb96839-9643-4601-9c97-f6e51737d40f:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":116},\"7eb96839-9643-4601-9c97-f6e51737d40f:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":9},\"7eb96839-9643-4601-9c97-f6e51737d40f:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"7eb96839-9643-4601-9c97-f6e51737d40f:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Brown rice\"},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":123},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":2.7},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"811a272e-fb34-4c8f-b1ac-751204513f8e:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Chickpeas\"},\"811a272e-fb34-4c8f-b1ac-751204513f8e:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"811a272e-fb34-4c8f-b1ac-751204513f8e:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":164},\"811a272e-fb34-4c8f-b1ac-751204513f8e:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":8.9},\"811a272e-fb34-4c8f-b1ac-751204513f8e:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"811a272e-fb34-4c8f-b1ac-751204513f8e:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"70437052-175f-439a-a1e2-a99f667b519c:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Baby spinach\"},\"70437052-175f-439a-a1e2-a99f667b519c:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":30},\"70437052-175f-439a-a1e2-a99f667b519c:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":7},\"70437052-175f-439a-a1e2-a99f667b519c:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":0.9},\"70437052-175f-439a-a1e2-a99f667b519c:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"cup\"},\"70437052-175f-439a-a1e2-a99f667b519c:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"b63dc146-ae6e-4724-9a69-e395f6631c18:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Salmon\"},\"b63dc146-ae6e-4724-9a69-e395f6631c18:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"b63dc146-ae6e-4724-9a69-e395f6631c18:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":208},\"b63dc146-ae6e-4724-9a69-e395f6631c18:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":20},\"b63dc146-ae6e-4724-9a69-e395f6631c18:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"b63dc146-ae6e-4724-9a69-e395f6631c18:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6b736af4-78f6-437e-a56a-5204126bbb25:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Avocado\"},\"6b736af4-78f6-437e-a56a-5204126bbb25:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"6b736af4-78f6-437e-a56a-5204126bbb25:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":160},\"6b736af4-78f6-437e-a56a-5204126bbb25:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":2},\"6b736af4-78f6-437e-a56a-5204126bbb25:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"6b736af4-78f6-437e-a56a-5204126bbb25:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Olive oil\"},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":14},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":119},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":0},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"tbsp\"},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Egg\"},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":50},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":72},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":6.3},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"each\"},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Tofu\"},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":144},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":17},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"15b2cd07-231d-4704-9930-b9c042e036ff\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"7228400f-295a-4d14-bf5b-bd9b8e8d27eb\",\"label\":\"A\",\"width\":145},{\"id\":\"f79ef98b-1812-48f5-82cc-c28641a6c62e\",\"label\":\"B\",\"width\":145},{\"id\":\"aa95aa72-d4f7-441e-93ff-98ce338ec06f\",\"label\":\"C\",\"width\":145},{\"id\":\"4d5f9d84-5ae9-4319-8fee-da9d64963ae6\",\"label\":\"D\",\"width\":145},{\"id\":\"a9581146-88fd-46a7-9576-10e5ecad94e6\",\"label\":\"E\",\"width\":145},{\"id\":\"213c6c56-d482-4d51-9851-36341d65ece1\",\"label\":\"F\",\"width\":145},{\"id\":\"dbf59e6c-7e8e-43b3-b2b4-0f7eceb0c206\",\"label\":\"G\",\"width\":145},{\"id\":\"e9718a52-8c1e-4199-83bd-91d03b18e9c2\",\"label\":\"H\",\"width\":145},{\"id\":\"0fa0527b-db80-4370-baec-eac54aadb91b\",\"label\":\"I\",\"width\":145},{\"id\":\"207fa669-44a2-49f0-8475-ad1a71383912\",\"label\":\"J\",\"width\":145},{\"id\":\"d808a53c-2e20-4a9f-af12-f6e7307b16c8\",\"label\":\"K\",\"width\":145},{\"id\":\"d3ee88dc-27be-428b-9edd-c388954a9bea\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"ca531c39-b612-4e54-8f3c-971b4a8a040f\"},{\"id\":\"34227615-7684-418a-8cb9-fdcc58c1c7e2\"},{\"id\":\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d\"},{\"id\":\"bf8325a2-191f-40ff-9e90-cd0e9a143e67\"},{\"id\":\"895fee2a-597e-4366-adfd-abd8f7fef7e5\"},{\"id\":\"358085c0-b2fe-4a30-b2fe-f65a7225966a\"},{\"id\":\"94f6e86c-f88d-4886-a37c-c9045375f0c9\"},{\"id\":\"72a2c2ae-125e-4de6-b948-8405dbdb3031\"},{\"id\":\"21eae1de-2b91-45cf-b6c8-35ce68d68550\"},{\"id\":\"f92817a2-7442-48c3-a163-bfe56d3b8400\"},{\"id\":\"0a2ff836-6258-4297-92dd-460778885820\"},{\"id\":\"3ac91401-1324-40e2-b2bf-4713edc9183e\"},{\"id\":\"8a5a03d8-d6b2-4297-8bd2-f45ba493254d\"},{\"id\":\"1703fa5f-f780-450d-bce6-fd91d60bac24\"},{\"id\":\"463da70a-0cd7-46b9-8b2a-3ba17bac7128\"},{\"id\":\"97b14837-d01e-45f8-a6a9-1bc0dd286d50\"},{\"id\":\"45db993a-5af6-4d93-a2f7-4ab56bf430e5\"},{\"id\":\"809b60d3-3c06-4ceb-b5d6-288c6f305d40\"},{\"id\":\"1d283e39-b06b-4f6c-9d0b-f5007a9f5dbd\"},{\"id\":\"199315df-350b-49ad-bca5-d0b26faa1f8b\"},{\"id\":\"b584e38f-98c5-4f64-95b2-f529c66434ef\"},{\"id\":\"e859d210-1026-42c3-a291-82f10fcb8d63\"},{\"id\":\"a47d8037-13cc-4343-b287-ebdbbaef1ae0\"},{\"id\":\"dbb9fa0d-e2f4-4186-b618-d162d18689ed\"},{\"id\":\"f69b4d40-f94a-4e48-805b-7b9afa611ec1\"},{\"id\":\"643b6864-dcef-4ac7-9172-c7a88be4439e\"},{\"id\":\"6dde3415-6d54-441e-9082-00d521b2721a\"},{\"id\":\"e4e599ed-5bda-4afc-b25f-4b8d5256fd04\"},{\"id\":\"7b4ef115-6447-4fa5-9e23-aad7046c33b4\"},{\"id\":\"5fddc240-85b8-4a90-a1b9-3ac55386cb15\"},{\"id\":\"bc6a5689-9ab0-481a-8bde-88ef3f060993\"},{\"id\":\"c0c3df3c-128d-404a-bd8b-3dfa901d4552\"},{\"id\":\"92d631f0-2dcf-47db-b542-3122539af1c7\"},{\"id\":\"9fcbe3cf-ea2e-4ae0-84e6-2bd2a8d4206b\"},{\"id\":\"797a5af8-a8d2-4536-9bd1-ff21fead4ef5\"},{\"id\":\"6aa32b43-abf4-4dc1-984a-a00e473fae49\"},{\"id\":\"8d6d3bc4-c9a2-4543-8844-b8a28f5ac90f\"},{\"id\":\"443d915d-0234-473b-a904-4ded61dd1e52\"},{\"id\":\"0c96e376-b689-4a21-9c38-7bd60b7fc988\"},{\"id\":\"e563cbdf-ccb6-426c-9620-d5a4e416df32\"},{\"id\":\"1241431a-d54c-4ad8-9c6f-25b55a1b9452\"},{\"id\":\"51c78ecb-2799-4ca7-b53e-c619ae6ab0b4\"},{\"id\":\"cc454042-1910-4805-828b-2a37c1c84067\"},{\"id\":\"d96e3d5e-0b86-4cab-bd70-3d3bc8f9fbe8\"},{\"id\":\"121c62a1-8413-404c-9908-ce76f587c4f6\"},{\"id\":\"ec7bbbb2-0ba1-478f-878a-40659c02fd00\"},{\"id\":\"c63d5971-d0f4-48ea-b58d-210650e46104\"},{\"id\":\"1890a86e-85cf-4eae-8003-a6100bccab14\"},{\"id\":\"6818e642-dafd-48fc-9aa9-404fa20fc48a\"},{\"id\":\"5a4c0705-3395-45e7-b05a-a8115c88c108\"},{\"id\":\"9dd9df90-17ac-4a85-8837-5c7d4d17ddee\"},{\"id\":\"a68ce758-f709-4aa7-854c-1b20e4aa0460\"},{\"id\":\"631e3c98-17fb-4a21-8095-5e9caf1c5c35\"},{\"id\":\"a77706a6-1a8b-47cb-8046-ca08477118bb\"},{\"id\":\"1423e8e0-3be8-4740-8036-e0bf8fc16aba\"},{\"id\":\"7d39c09a-21a5-49b6-8d6b-76d3fec6cf35\"},{\"id\":\"373c685f-6ab6-42b9-9cc2-7e37e61bc90d\"},{\"id\":\"f59800f1-7845-482f-8307-4485a993876d\"},{\"id\":\"ecb17e02-40aa-4def-b860-07dacd8ce9fb\"},{\"id\":\"8c093891-bd53-4885-96de-656b796b98ad\"},{\"id\":\"6b815be0-42eb-4d14-aeb5-176e122fa211\"},{\"id\":\"80ad5e3b-05a9-4961-b928-cf665b067621\"},{\"id\":\"5909849b-4034-4aa4-a695-01adcade4bf2\"},{\"id\":\"9c55a5f9-2741-4291-adc5-ca63de876436\"},{\"id\":\"4246bd1b-bcbf-4e5e-8807-d02fee79fcfd\"},{\"id\":\"26e1d909-fa50-4f91-a2c9-79c382153793\"},{\"id\":\"d9746066-f4e4-4285-9964-29959caa538c\"},{\"id\":\"070975e1-a892-4c44-9937-1f4b963b36ae\"},{\"id\":\"6a69dc55-5952-4ea7-b030-df0f46f3e4b0\"},{\"id\":\"2f12e314-d4a8-456a-a3bc-a30a18a8fb19\"},{\"id\":\"2f2d9104-24d7-4028-9abc-42e5881969b7\"},{\"id\":\"b6aa1cd0-5eb3-4618-bcc1-3bddd56f9171\"},{\"id\":\"4198403f-4d80-4bcc-abfc-f8b35f63f371\"},{\"id\":\"cd22bfe5-13c4-459e-a9d9-b5dea38ead7c\"},{\"id\":\"d673f9a3-fd2c-4518-9079-5dc43487b4d8\"},{\"id\":\"27d7e2b8-4e64-4416-ac77-1b7f76a9192a\"},{\"id\":\"fd7238f3-8e4c-4ba7-bf89-3e614138b1f2\"},{\"id\":\"927a3a5f-9e3e-4671-8146-8bb81d4e8da1\"},{\"id\":\"afa5f660-b367-4418-9c7f-e21569fdc95e\"},{\"id\":\"a855cdae-6177-450a-b7cd-554dc9499fa1\"},{\"id\":\"8dfb0de5-8ae1-4cfe-aae5-dce7467bcec6\"},{\"id\":\"b62e26f7-f9f7-4dcb-bd37-6ed8f482b160\"},{\"id\":\"2f1f88cb-50f8-40be-8e18-8459701bc112\"},{\"id\":\"4108ec35-2dee-4ba7-91e2-19874ef8e89c\"},{\"id\":\"4e755737-a100-4a00-8907-25c8688727f3\"},{\"id\":\"943791cd-d55c-4a2d-94e4-10c72232acbf\"},{\"id\":\"eafe3968-3196-4325-b20c-d5e6b4927f6f\"},{\"id\":\"9b286afb-2ef8-4b7a-a168-4aa27686ccd0\"},{\"id\":\"8acc5ccd-1770-4848-bf29-5385549fae06\"},{\"id\":\"1e67afe5-00e3-4ef5-8542-2452fc0ac326\"},{\"id\":\"76072401-94cc-4ae9-8cf4-75090ddb1565\"},{\"id\":\"47580a62-7a77-43f5-9072-a2f9eeb906b9\"},{\"id\":\"cf3a351d-80f7-4637-82cc-6c502cdacb8c\"},{\"id\":\"e9c986d6-775d-4893-b73d-1729d272db80\"},{\"id\":\"4c88feb6-13d3-461f-ab9e-52ec8151ab50\"},{\"id\":\"4d5a63bb-ee31-49fd-a2ec-d127a9b21ae0\"},{\"id\":\"d711e181-f769-4b7f-ae83-09e56a130a4a\"},{\"id\":\"5e4324d2-b995-4fd5-97d6-dbcc4899d044\"},{\"id\":\"80fde2d7-bd7e-4051-9c36-db16d45cffb2\"},{\"id\":\"3206bc49-8865-4eb3-80b9-a86133d07f64\"}],\"cells\":{\"ca531c39-b612-4e54-8f3c-971b4a8a040f:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Meal\"},\"ca531c39-b612-4e54-8f3c-971b4a8a040f:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Ingredient\"},\"ca531c39-b612-4e54-8f3c-971b4a8a040f:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":\"Amount (g)\"},\"ca531c39-b612-4e54-8f3c-971b4a8a040f:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":\"Calories\"},\"ca531c39-b612-4e54-8f3c-971b4a8a040f:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Notes\"},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Blueberry breakfast\"},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Rolled oats\"},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":60},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":225},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Photo: breakfast-demo.png\"},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Blueberry breakfast\"},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Greek yogurt\"},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":170},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":100},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"High-protein breakfast\"},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Blueberry breakfast\"},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Blueberries\"},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":80},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":46},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Fresh fruit\"},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Lentil bowl\"},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Red lentils\"},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":180},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":209},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Batch cooked\"},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Lentil bowl\"},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Baby spinach\"},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":30},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":7},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Add after cooking\"},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Salmon rice bowl\"},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Salmon\"},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":150},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":312},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"1b6b89aa-6ecd-4203-a123-88649236afb3\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"c1d8c057-e6f3-4706-a4ef-58e67d3d6577\",\"label\":\"A\",\"width\":145},{\"id\":\"a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\",\"label\":\"B\",\"width\":145},{\"id\":\"12dd63c3-e674-4092-83d9-65b05b752fd2\",\"label\":\"C\",\"width\":145},{\"id\":\"76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\",\"label\":\"D\",\"width\":145},{\"id\":\"3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\",\"label\":\"E\",\"width\":145},{\"id\":\"80ad83a9-f38f-4985-8692-136618c2d3be\",\"label\":\"F\",\"width\":145},{\"id\":\"f7c02e20-e42e-4e9b-8044-3d24d4d16efb\",\"label\":\"G\",\"width\":145},{\"id\":\"b54e3d4a-b984-4101-bd42-a55473d3800e\",\"label\":\"H\",\"width\":145},{\"id\":\"9dbeb3e5-ce74-46c0-9080-941a9e7833b8\",\"label\":\"I\",\"width\":145},{\"id\":\"da6d42ca-d8a4-43ba-9380-5830948cca95\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648\"},{\"id\":\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc\"},{\"id\":\"86b42a47-f127-4f01-a376-ce4bcafe1c25\"},{\"id\":\"c86de482-fb6a-4b15-91ee-a04092db8a3a\"},{\"id\":\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2\"},{\"id\":\"b9b9c2be-c7a5-41af-a532-c7e92789dfe2\"},{\"id\":\"2e328e13-a8f9-4c10-9d34-50c6f38714d1\"},{\"id\":\"c8e33781-8b75-4e9f-9e40-194b572f8978\"},{\"id\":\"68bb978d-20ed-44f7-8fe9-aa639cc9656c\"},{\"id\":\"c62d1d51-e4f2-46bf-a6b4-2baf0d54401e\"},{\"id\":\"b23864d0-bbde-42da-bb74-fff0f949d684\"},{\"id\":\"f3ed9b34-1af7-4dfb-bac8-35ea7ea07605\"},{\"id\":\"4103c21a-ad4f-40d1-a080-c48cd62e40c9\"},{\"id\":\"cc2469dd-f708-43d2-9fa6-5fcbd6167b8f\"},{\"id\":\"9d429c85-cc40-4561-ab29-a85afd6a1941\"},{\"id\":\"fd352381-5139-434d-b4ad-12cec39f4d11\"},{\"id\":\"f38c6885-e7cc-4d32-a640-573cbbd09267\"},{\"id\":\"677f7726-ba45-4199-b31e-44a14eb0b961\"},{\"id\":\"ead3464c-c1b3-487f-ad52-4b55123f2b3a\"},{\"id\":\"adaff181-7505-4cb2-b422-24536730d479\"},{\"id\":\"dd3ab2d6-7971-4d2c-8a4e-521126dd7c1d\"},{\"id\":\"212c6f0f-3bd7-43a5-8294-ed93b985f5af\"},{\"id\":\"95a04c8c-bfb6-4dfb-95c3-d196ddc8d1f0\"},{\"id\":\"cb60dd73-d555-4b28-9440-12075eb38171\"},{\"id\":\"377d6623-599a-4312-839c-4a582ffad1bf\"},{\"id\":\"c80905e2-556a-410c-8af5-17457a649b33\"},{\"id\":\"783b4294-e1c1-40db-999b-331e0a1d4c79\"},{\"id\":\"d8ca5e68-de04-4799-99a2-933cc8567191\"},{\"id\":\"aebd4548-396b-42a8-8adc-eab3a2363896\"},{\"id\":\"1cc22ada-bc74-4bdd-8943-91528ecb871a\"},{\"id\":\"79172fa7-006b-4502-803b-fc5f619e8278\"},{\"id\":\"0fd86c99-7c91-4f41-b985-30befd7d36f5\"},{\"id\":\"78fb28e3-a6ea-4751-aef2-18e3fbb52da0\"},{\"id\":\"e248b157-618d-4a5c-88f0-b4cfda990a77\"},{\"id\":\"87cdb2ac-78bd-4223-8821-a6d9084f4276\"},{\"id\":\"d2beed49-8395-4119-be99-f8ea8d6601df\"},{\"id\":\"6e664ef7-fe88-45a1-8b62-2b1c025d015f\"},{\"id\":\"4a28a7e9-bad6-4c54-9f06-31beb91d9f00\"},{\"id\":\"8db4f166-a124-49d1-afaa-31068fd8ea0f\"},{\"id\":\"88207e92-4caa-46e1-86f9-bf40b4e0923f\"},{\"id\":\"392ac95a-e2aa-448e-ad02-67d54deff5bd\"},{\"id\":\"fc6e052c-33e0-4762-a7d3-442d3d56aff2\"},{\"id\":\"55b1ce56-b5cb-471b-9841-3a587cc38ad4\"},{\"id\":\"a32da142-2e3f-48be-a87a-c6a5e3e3752c\"},{\"id\":\"97a92a6f-a373-48a0-b9a2-3eacacea2751\"},{\"id\":\"68455493-99ba-4ce6-88dd-879c756a8e98\"},{\"id\":\"30d322f6-c1d9-4283-8336-d7ba1733fb31\"},{\"id\":\"5f8cb401-bf80-4992-9cde-2b1e1f7aa1d9\"},{\"id\":\"d4c4e5b5-40e5-4755-8d4d-22ef464db430\"},{\"id\":\"ad8ae8a6-5994-4e24-83fc-76db9a0fa905\"},{\"id\":\"a1c6fd95-dc17-4bda-a916-41e2817ff440\"},{\"id\":\"4f32ad06-ba66-483c-bff8-6fcd0b5aa996\"},{\"id\":\"79094717-bacb-445c-b142-bd76bdb6bd10\"},{\"id\":\"c5f338fc-b3f8-4876-9ae7-e5b561e61fdc\"},{\"id\":\"68ddf2d8-7bca-4658-b3e2-be002917fec8\"},{\"id\":\"2d8445c1-502d-42f0-ab5c-379283b02d44\"},{\"id\":\"82f89d18-8f90-4f97-914e-4585b06ca84c\"},{\"id\":\"4c155014-ed7e-42d6-9be3-40ab366469d8\"},{\"id\":\"a849d5dd-35a6-4d6b-82aa-416bc98604ed\"},{\"id\":\"a2d84a8f-6f29-4f3d-aaca-ec50dcbbe479\"},{\"id\":\"631705c5-8a7c-4ea6-a040-7f49a5f697e2\"},{\"id\":\"6a0077f7-d1cc-4238-b811-2e873f583064\"},{\"id\":\"feea86c7-52d5-49bf-b3ca-c9544a1d62c8\"},{\"id\":\"4e18c2b3-a909-45d8-8c4c-8dcb5acb088d\"},{\"id\":\"2f129467-7d56-4422-932d-6e5e92d2aa0d\"},{\"id\":\"16d6ed08-7cb0-4966-ae00-b54e2162bcf1\"},{\"id\":\"06c7c110-2047-4f74-ba35-f4c77e2569f9\"},{\"id\":\"56bcac01-f018-4c78-a746-f5389c7512c4\"},{\"id\":\"7b8f6654-0d5c-41db-9904-53254a026e55\"},{\"id\":\"42ed1b67-3b43-4e3c-883a-82faffd1443a\"},{\"id\":\"9bfcf333-4659-4bc4-906b-17cb44487d8a\"},{\"id\":\"76968652-d5f4-4883-9540-26ce68b12f97\"},{\"id\":\"0a5f460f-817c-4c04-87d1-699d791dff0c\"},{\"id\":\"587dfb24-8484-450a-a905-01c78846e409\"},{\"id\":\"b4d6c2e4-63a0-4353-bb6e-bc23a6ad5fd2\"},{\"id\":\"f9880cdb-88f1-4078-b9c9-ff697938b5d2\"},{\"id\":\"a320d356-ba0f-4e19-8905-2bb32995fd23\"},{\"id\":\"d73cba68-a0c2-47ee-9df3-22f68ee1f70f\"},{\"id\":\"9b814572-b8e8-4966-a14c-8c474b9f96e8\"},{\"id\":\"5abf3bf1-415d-4c91-8641-7e1652ce8694\"}],\"cells\":{\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"Date\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Food\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":\"Amount (g)\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":\"Calories\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":\"Protein (g)\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Notes\"},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"2026-11-28\"},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Blueberry breakfast\"},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":310},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":371},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":23},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Breakfast\"},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"2026-11-28\"},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Lentil bowl\"},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":210},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":216},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":17},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Lunch\"},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"2026-11-27\"},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Salmon rice bowl\"},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":350},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":558},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":35},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Dinner\"},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"2026-11-27\"},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Greek yogurt\"},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":170},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":100},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":17},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"2ca5a55f-cd69-4ea0-910d-bc287d4c71fb\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"1c64de23-a2ec-49d6-8657-4d8c5767b093\",\"label\":\"A\",\"width\":145},{\"id\":\"5e1f4ea7-8f52-448f-a301-e0f92ca85b5e\",\"label\":\"B\",\"width\":145},{\"id\":\"e191ba22-34bd-4470-b65a-47a2c5a67616\",\"label\":\"C\",\"width\":145},{\"id\":\"e3894dcf-1b98-40fa-a6e6-2cb62978e38e\",\"label\":\"D\",\"width\":145},{\"id\":\"91bf056a-96a2-4ba7-ab8a-c66fe687044b\",\"label\":\"E\",\"width\":145},{\"id\":\"7ae0e2df-3616-4dd4-b44a-4a7cbcc9fee7\",\"label\":\"F\",\"width\":145},{\"id\":\"1a73ec2c-faa5-470d-829f-6c1290df4b39\",\"label\":\"G\",\"width\":145},{\"id\":\"ba751a8f-beff-4210-8a05-4dc3760bfd9d\",\"label\":\"H\",\"width\":145},{\"id\":\"c0a0d374-6ec3-4144-8b45-6688e8bdd80f\",\"label\":\"I\",\"width\":145},{\"id\":\"83d4efbc-c8d5-4789-affd-d009b94f4e90\",\"label\":\"J\",\"width\":145},{\"id\":\"766a328b-986f-4a06-a7e5-ae486569de1f\",\"label\":\"K\",\"width\":145},{\"id\":\"5e0556bc-7142-4a74-996e-dde9a6350b56\",\"label\":\"L\",\"width\":145},{\"id\":\"95d46cc6-f880-430c-b8b9-06fd1b07b33e\",\"label\":\"M\",\"width\":145},{\"id\":\"9be7afd0-a8f4-4dd9-9126-2c715d951cda\",\"label\":\"N\",\"width\":145},{\"id\":\"de9141a2-dec4-458f-adbc-b9868c3db663\",\"label\":\"O\",\"width\":145},{\"id\":\"8fae9ba5-94f8-4f68-9060-cc12b45809e0\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"f22ceeae-4f4e-46d6-81ac-aa48799ace38\"},{\"id\":\"bf0dee37-d3c8-4fd0-a358-5b17c5b459f8\"},{\"id\":\"05ec4f5c-78e4-4a55-a258-4a7e7fc116d5\"},{\"id\":\"16df29bc-f149-4e12-9992-8024017d1af4\"},{\"id\":\"99ed8712-420a-4f6e-be50-da9a36b0a3b1\"},{\"id\":\"f05fcce9-9741-48b6-b377-2fb198f44501\"},{\"id\":\"9fd5b035-876e-44a6-958d-53d55d7034c7\"},{\"id\":\"2a56f71f-5e5c-4cbf-8406-db05b9d33db7\"},{\"id\":\"25522bc1-109d-44f6-bfd4-b32da81471d6\"},{\"id\":\"c99bf4d6-bb66-467d-9173-f4cc99dbd068\"},{\"id\":\"c1eb552a-4c43-43bd-b98a-35fc3af5d2db\"},{\"id\":\"a58bcd7f-2a93-438a-88e3-d2c40a49b79b\"},{\"id\":\"5dd45511-3f44-4425-b940-f10a2cc54242\"},{\"id\":\"93f9f716-f88f-4a49-9088-870a24f9d7c0\"},{\"id\":\"61dbf219-5405-4860-bdd2-5476c783cfe8\"},{\"id\":\"cc208550-796a-428c-8083-72d8727341d8\"},{\"id\":\"093acce5-9a25-4453-a82a-8e8027a8588b\"},{\"id\":\"631d64d0-088f-4388-8e7d-c413e9995b6b\"},{\"id\":\"440afd4f-e18f-4c19-b185-facdc6317d5b\"},{\"id\":\"eecdd4e2-1faa-440a-9f3c-a869fa1502b4\"},{\"id\":\"98c6f3eb-47f2-4cde-a4b8-60fd662f2a9a\"},{\"id\":\"001d06dc-1323-4089-bc99-ba8b480c4e01\"},{\"id\":\"dfda0d8e-8374-47cf-a4e2-2a88de769a1a\"},{\"id\":\"277a5657-b766-408b-af92-c08d43716c7d\"},{\"id\":\"b8cad0f9-fbc0-4806-be77-2dc8527ff222\"},{\"id\":\"ad759cfc-ab80-4944-80f1-ea3f509e6c20\"},{\"id\":\"565a0be7-1816-41a9-a875-16d430d740b5\"},{\"id\":\"1d811605-5ad8-4d14-a150-01ec28a33667\"},{\"id\":\"a5ff8247-6eca-454d-a67d-5601b459ed3d\"},{\"id\":\"2c5a8227-19ef-4d98-8b69-18881b08b5cc\"},{\"id\":\"3100b98b-411b-4c3e-9340-8a9fe536aac4\"},{\"id\":\"849b318e-c0f2-408f-aa27-6a404f10600b\"},{\"id\":\"3c5216b6-6b8e-4979-af7d-e4875397052f\"},{\"id\":\"db2b1a9f-b435-4e6a-9b8f-0c337837ee04\"},{\"id\":\"ff197a36-c8a0-458a-aa9b-a241f85ae1fe\"},{\"id\":\"b31d3b78-4481-4ba0-bbb0-9c0c472709b5\"},{\"id\":\"efd17b8b-f93e-4129-8db4-3a72c16eebf5\"},{\"id\":\"93ddcd0d-e182-439e-b149-596115b06e5f\"},{\"id\":\"709afca1-098d-47de-89c3-b9b50dc8f5b9\"},{\"id\":\"676ae372-08fb-405a-8049-7501d850e105\"},{\"id\":\"6f5024a6-6037-447a-94c6-e05c1c45e92e\"},{\"id\":\"0d5f515d-6ec8-494e-a15e-915e953d5945\"},{\"id\":\"edf56214-4c5f-46b2-afb9-9729bdd6c3fb\"},{\"id\":\"a82fd0f9-e6c8-4b34-a8c4-ac4a719baff9\"},{\"id\":\"07318f7f-cec4-43e6-8e63-f7215134a795\"},{\"id\":\"980cbaa2-cb65-4a6b-856c-afdda42285d6\"},{\"id\":\"2740d0a2-f782-4218-9a47-a5d36d9dd59e\"},{\"id\":\"9f977d9c-3d55-41a5-9183-0a882e9ebdbf\"},{\"id\":\"6fb04e85-eb8f-4de3-aad5-c1ca3668a4a5\"},{\"id\":\"abc77ad7-f668-4ead-b617-59d6fee914ab\"},{\"id\":\"a03daa3e-9940-4c9d-b5eb-69fac162742f\"},{\"id\":\"55701925-307c-4aa8-bda7-73ce775e110b\"},{\"id\":\"9e9c098e-63d9-44af-af32-75b6428385ff\"},{\"id\":\"1066109b-7162-4930-adf2-bde9f04b2b95\"},{\"id\":\"b494eb27-47da-4250-994c-d059d926f699\"},{\"id\":\"b595b07e-5485-4555-b187-1d00a5c7fa71\"},{\"id\":\"cb6a7d08-ee59-471e-b345-4caaea58500f\"},{\"id\":\"152221d1-7edc-43a1-b43a-8991bf5a16e1\"},{\"id\":\"c7fe71fa-5991-41a4-9784-5e01a5a85133\"},{\"id\":\"e6953f08-d427-4913-aa02-5c382c2f9a10\"},{\"id\":\"5cdb568d-53ed-4c0c-9edf-fdee8bf85b53\"},{\"id\":\"a6e948da-9c31-4ca8-bffb-987d8bcf24c4\"},{\"id\":\"75d5f441-3179-4915-abaf-d9bb9978273c\"},{\"id\":\"ac01f7a5-3939-4a27-b3c2-1d64b8be0b58\"},{\"id\":\"6b7b36ec-ac27-4520-8eda-d0149a2c8522\"},{\"id\":\"1a122b3b-b186-4439-86a7-a270558693f0\"},{\"id\":\"ec87b23d-fbec-40e4-9818-64b5c623ff26\"},{\"id\":\"918fc03e-3712-469d-bfad-347deea7b714\"},{\"id\":\"90ce6ad1-a55b-4afb-b645-bd367c32550e\"},{\"id\":\"7ffe3bef-4dcd-4f66-8442-dd11b4217d59\"},{\"id\":\"564bdccf-c282-4f7a-8955-89572152720a\"},{\"id\":\"3d7b010d-4c22-4a96-bc10-fb1afd2fc973\"},{\"id\":\"2e00e647-922d-49fd-b1c3-e62043d68a1b\"},{\"id\":\"5d34d26b-b974-4344-a83d-5aa55d96a727\"},{\"id\":\"5ef67c51-a79b-4c22-aa2f-87413f070a47\"},{\"id\":\"f3bdb148-fce7-43cb-b2b9-3c649c642dd3\"},{\"id\":\"15e5edfb-6bfe-4253-87a4-fed2264b481d\"},{\"id\":\"57b331a5-8bf4-4de1-874c-a8bc29a1631f\"},{\"id\":\"49abd2dc-b851-4d55-ac24-8ec23978b925\"},{\"id\":\"3bc490db-929e-495c-801b-f6fe0c3ca1c5\"},{\"id\":\"5797aa8d-ff40-4cf5-8fb8-f26dd30fb07a\"},{\"id\":\"1230697d-5c13-4b83-9c14-40bed091c118\"},{\"id\":\"13f61052-0d8b-4dbd-9ba2-23d6d9191f8b\"},{\"id\":\"92da3339-eba3-4e25-bcae-483eb4330fda\"},{\"id\":\"f1390ba2-597e-4b64-ba93-15fa0d339429\"},{\"id\":\"a15e30f9-5b18-43af-9697-93c901801106\"},{\"id\":\"1d968ba3-eb5a-44b9-ab9c-5444a3fd8b75\"},{\"id\":\"bd5e0443-f920-4c8e-b228-3391ebcea456\"},{\"id\":\"aade8a08-4dfb-4c06-8e29-fbac123e848f\"},{\"id\":\"b9a0e89d-1c2b-4fa0-9f92-9c38d20ba4e3\"},{\"id\":\"8e6c4c45-75bf-4073-91e0-80212313a8c3\"},{\"id\":\"8b871279-e524-49d5-89a4-80f71a2c54be\"},{\"id\":\"eb1e5616-b6c0-4537-b2b9-dfd395635957\"},{\"id\":\"0eb78377-2091-42a3-93d8-87e06e1b5abd\"},{\"id\":\"b55b2ade-2e8d-407b-afa4-5d0b0b7e759b\"},{\"id\":\"7706071e-55be-467d-b383-4982e686b160\"},{\"id\":\"0607d72c-398c-44ff-ac1e-7a625c65e234\"},{\"id\":\"4cc6d5b4-fe98-4a51-872e-2635c099f869\"},{\"id\":\"ac814fcb-ec4d-4eff-8950-b4597724429f\"},{\"id\":\"b574e156-3e0c-4458-96bb-2a88474d835a\"}],\"cells\":{\"f22ceeae-4f4e-46d6-81ac-aa48799ace38:1c64de23-a2ec-49d6-8657-4d8c5767b093\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"05ec4f5c-78e4-4a55-a258-4a7e7fc116d5:1c64de23-a2ec-49d6-8657-4d8c5767b093\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"99ed8712-420a-4f6e-be50-da9a36b0a3b1:1c64de23-a2ec-49d6-8657-4d8c5767b093\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"356dd6a4-9663-478a-989f-7bb174e6adc4\",\"columns\":[\"8a4e5e67-e0e0-4888-b9ee-7eb082c1d261\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"4e6254ec-05c2-492c-a4af-b8e939138167\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"9343dec4-8f83-4c78-b767-01e4cd4080c3\",\"label\":\"A\",\"width\":145},{\"id\":\"47d16924-460a-4b80-a051-313cd75ee9bb\",\"label\":\"B\",\"width\":145},{\"id\":\"312ba951-2a3c-4be6-b4d5-210c88cddc52\",\"label\":\"C\",\"width\":145},{\"id\":\"4365a9c2-aaae-472d-b4b7-c09b9a623c78\",\"label\":\"D\",\"width\":145},{\"id\":\"f8495609-79e3-4979-a4cd-095835e8de78\",\"label\":\"E\",\"width\":145},{\"id\":\"b3afe3cd-2cf2-4d6c-80bf-5e19f632a73a\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"bea1b7f3-b9c6-4b75-a1bd-b659d3450961\"},{\"id\":\"8cd15d7a-63d0-4aff-a501-ba3fe74981b1\"},{\"id\":\"199ee8eb-9980-4724-a84e-177195b0d03c\"},{\"id\":\"ab985272-62db-4daa-8071-48e54e0c7caf\"},{\"id\":\"4333cb8b-15f0-4292-b26b-984fea43aea4\"},{\"id\":\"6e870b7e-f184-4476-b9ca-b96b3e202de9\"},{\"id\":\"63d972a9-c501-4ea1-a3cb-e27278d5c8b0\"},{\"id\":\"a2f0a573-681c-4dd6-8a5e-d49491d23f21\"},{\"id\":\"13fb9c7a-ac57-4cad-8e1d-a6ad0eea80e3\"},{\"id\":\"c75b5c75-c91a-47d0-9cc0-dd65bc1f7999\"},{\"id\":\"a5a94630-a7e7-409b-a0da-f6f4f7c0de59\"},{\"id\":\"427ef0a5-e2d9-43e8-bd29-604b1ba17f18\"},{\"id\":\"36d527bf-c935-4f81-81c3-15c1659a8215\"},{\"id\":\"32413f68-e1ac-4603-b8d8-63db72a682ee\"},{\"id\":\"5cffdd16-52ae-48c3-b16f-1679b917ac04\"},{\"id\":\"acc78b44-c7c9-4caa-8060-c40f12c43cd2\"},{\"id\":\"03c89c64-c8a4-480e-86c3-cd4306017150\"},{\"id\":\"167af621-8ca8-4d97-b8ee-387ee3a8ce91\"},{\"id\":\"712e13ff-fc71-47a8-90b1-3090bfdc5825\"},{\"id\":\"d3078f3d-d9af-4eab-a2a7-fe4fea0e7183\"}],\"cells\":{\"bea1b7f3-b9c6-4b75-a1bd-b659d3450961:9343dec4-8f83-4c78-b767-01e4cd4080c3\":{\"value\":\"Unit\"},\"bea1b7f3-b9c6-4b75-a1bd-b659d3450961:47d16924-460a-4b80-a051-313cd75ee9bb\":{\"value\":\"Grams\"},\"8cd15d7a-63d0-4aff-a501-ba3fe74981b1:9343dec4-8f83-4c78-b767-01e4cd4080c3\":{\"value\":\"g\"},\"8cd15d7a-63d0-4aff-a501-ba3fe74981b1:47d16924-460a-4b80-a051-313cd75ee9bb\":{\"value\":1},\"199ee8eb-9980-4724-a84e-177195b0d03c:9343dec4-8f83-4c78-b767-01e4cd4080c3\":{\"value\":\"tbsp\"},\"199ee8eb-9980-4724-a84e-177195b0d03c:47d16924-460a-4b80-a051-313cd75ee9bb\":{\"value\":14},\"ab985272-62db-4daa-8071-48e54e0c7caf:9343dec4-8f83-4c78-b767-01e4cd4080c3\":{\"value\":\"cup\"},\"ab985272-62db-4daa-8071-48e54e0c7caf:47d16924-460a-4b80-a051-313cd75ee9bb\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"1da6e9d5-e2f0-4e8b-bc1e-3b6b9e65e53f\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"471938e1-0e19-4896-9cc7-a1765c9ff52d\",\"label\":\"A\",\"width\":145},{\"id\":\"10d6ada8-e31d-4f26-b968-508a618b0af4\",\"label\":\"B\",\"width\":145},{\"id\":\"8fdbc80e-b3a5-489d-857e-3d047a8efa38\",\"label\":\"C\",\"width\":145},{\"id\":\"1a27f7bf-cd21-4a17-91f0-4358e61e5d80\",\"label\":\"D\",\"width\":145},{\"id\":\"d44c1451-fba0-41c0-bf0e-2fabd66c3d46\",\"label\":\"E\",\"width\":145},{\"id\":\"e241b9b5-d985-4e31-84a9-391897ce0265\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"35ee4457-acec-4372-85f7-d68b63e646f6\"},{\"id\":\"bbf9e52d-b74c-4130-a5a6-34df02549245\"},{\"id\":\"b0f1aefd-f7f7-4f1a-8b43-1506291d3b89\"},{\"id\":\"bc7b8fce-7555-4f88-bd84-62d52f9ca623\"},{\"id\":\"805a0ce3-8ed3-4826-8d2d-5b9f47360d9b\"},{\"id\":\"38a26c7d-df70-4f1b-bd9e-4e9cb83f1f1b\"},{\"id\":\"e7d1b88f-e792-484d-b336-f0dac67ee52a\"},{\"id\":\"ccf9d6ed-9275-4199-8c00-306da6d4813e\"},{\"id\":\"d00012bf-7ac3-44eb-858c-d1ddab462bfc\"},{\"id\":\"86e141ad-0f64-4f92-bf70-eac15ffd70ef\"},{\"id\":\"a549670b-a816-4ec7-8351-3fec557d552b\"},{\"id\":\"08fd2856-5b04-4051-94f6-c48393ad9894\"},{\"id\":\"16089997-c282-4608-9f8e-1d696d101cee\"},{\"id\":\"cbd54b76-d91c-44ad-9dfc-4704839caf4b\"},{\"id\":\"992b8d94-2344-4bf3-8bf1-28ce3bc124a2\"},{\"id\":\"3b5af3a9-bd86-4539-9d65-cbf257cf48f3\"},{\"id\":\"027a16e8-18f1-4358-914e-c48cbec5b761\"},{\"id\":\"365fc2b1-dde7-44ca-a7eb-41dc6768be41\"},{\"id\":\"f496f843-4645-48c2-a25c-d657b62a0032\"},{\"id\":\"b3b409af-a7d9-4738-bccd-315ab17738a8\"}],\"cells\":{\"35ee4457-acec-4372-85f7-d68b63e646f6:471938e1-0e19-4896-9cc7-a1765c9ff52d\":{\"value\":\"Group\"},\"35ee4457-acec-4372-85f7-d68b63e646f6:10d6ada8-e31d-4f26-b968-508a618b0af4\":{\"value\":\"Example\"},\"bbf9e52d-b74c-4130-a5a6-34df02549245:471938e1-0e19-4896-9cc7-a1765c9ff52d\":{\"value\":\"Grains\"},\"bbf9e52d-b74c-4130-a5a6-34df02549245:10d6ada8-e31d-4f26-b968-508a618b0af4\":{\"value\":\"Rolled oats\"},\"b0f1aefd-f7f7-4f1a-8b43-1506291d3b89:471938e1-0e19-4896-9cc7-a1765c9ff52d\":{\"value\":\"Protein\"},\"b0f1aefd-f7f7-4f1a-8b43-1506291d3b89:10d6ada8-e31d-4f26-b968-508a618b0af4\":{\"value\":\"Tofu\"},\"bc7b8fce-7555-4f88-bd84-62d52f9ca623:471938e1-0e19-4896-9cc7-a1765c9ff52d\":{\"value\":\"Vegetables\"},\"bc7b8fce-7555-4f88-bd84-62d52f9ca623:10d6ada8-e31d-4f26-b968-508a618b0af4\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"name\":\"Ingredients\",\"sheet\":\"9c7a858b-a8e7-42d1-ab85-d581af1c718a\",\"header\":\"cbd4310e-b345-44d7-887c-3cafd2c119a6\",\"columns\":[{\"id\":\"42efe54a-24e9-43d3-a03f-8b3ac921f96c\",\"name\":\"Ingredient\",\"column\":\"05284a54-d640-4670-a385-65b0b056e551\"},{\"id\":\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\",\"name\":\"Serving (g)\",\"column\":\"dbf060d9-ca14-41ab-8c82-bea7c23f0a59\"},{\"id\":\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\",\"name\":\"Calories (kcal)\",\"column\":\"313ea9f3-8398-4eb7-acc9-f002f4886adf\"},{\"id\":\"587b8ea6-e76f-4d0a-8cc7-31801ba7822b\",\"name\":\"Protein (g)\",\"column\":\"4d2f567e-2011-4bd6-a7df-f195aff97ace\"},{\"id\":\"112ec4c2-3cd1-4a74-8ea0-7cf5c3b235c2\",\"name\":\"Conversion Unit\",\"column\":\"45de532a-c737-47ae-ba51-661658a7ceb0\"},{\"id\":\"80d300c1-4601-4bb1-8f53-634ff8bb397a\",\"name\":\"Calories per g\",\"column\":\"dd07c285-601e-470e-be7a-65a8afc4c826\"}],\"rows\":[\"7bc2f08c-ab29-4e08-af21-eab8105e9d99\",\"743ab22f-a73b-45f8-a74d-231aff7dc885\",\"1f2d42b1-17aa-4e38-aee9-b3e98873341a\",\"7eb96839-9643-4601-9c97-f6e51737d40f\",\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54\",\"811a272e-fb34-4c8f-b1ac-751204513f8e\",\"70437052-175f-439a-a1e2-a99f667b519c\",\"b63dc146-ae6e-4724-9a69-e395f6631c18\",\"6b736af4-78f6-437e-a56a-5204126bbb25\",\"417cd8ce-5f63-434b-9587-e8d7dca4150d\",\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487\",\"278d2b7d-ac0e-41d9-a419-51ef08004d0d\"]},{\"id\":\"7092a431-afda-40b6-ae8e-a33b0a4ab657\",\"name\":\"Meals\",\"sheet\":\"15b2cd07-231d-4704-9930-b9c042e036ff\",\"header\":\"ca531c39-b612-4e54-8f3c-971b4a8a040f\",\"columns\":[{\"id\":\"b1af627c-fbae-4107-937c-14635013252e\",\"name\":\"Meal\",\"column\":\"7228400f-295a-4d14-bf5b-bd9b8e8d27eb\"},{\"id\":\"a3190182-f4c2-47c0-853a-c8c1dd1d0ce1\",\"name\":\"Ingredient\",\"column\":\"f79ef98b-1812-48f5-82cc-c28641a6c62e\"},{\"id\":\"63e2f80c-4c3d-42ea-851c-8b16448b394f\",\"name\":\"Amount (g)\",\"column\":\"aa95aa72-d4f7-441e-93ff-98ce338ec06f\"},{\"id\":\"8c94fbe5-708c-428e-a842-2657b7091818\",\"name\":\"Calories\",\"column\":\"4d5f9d84-5ae9-4319-8fee-da9d64963ae6\"},{\"id\":\"d0fa105f-fd3e-4e4e-900d-7ad455baa460\",\"name\":\"Notes\",\"column\":\"a9581146-88fd-46a7-9576-10e5ecad94e6\"}],\"rows\":[\"34227615-7684-418a-8cb9-fdcc58c1c7e2\",\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d\",\"bf8325a2-191f-40ff-9e90-cd0e9a143e67\",\"895fee2a-597e-4366-adfd-abd8f7fef7e5\",\"358085c0-b2fe-4a30-b2fe-f65a7225966a\",\"94f6e86c-f88d-4886-a37c-c9045375f0c9\"]},{\"id\":\"0792fb61-dd99-4456-9670-15643574baa9\",\"name\":\"Master\",\"sheet\":\"1b6b89aa-6ecd-4203-a123-88649236afb3\",\"header\":\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648\",\"columns\":[{\"id\":\"1b0a114b-7ba6-4420-9f79-f751d8f6257e\",\"name\":\"Date\",\"column\":\"c1d8c057-e6f3-4706-a4ef-58e67d3d6577\"},{\"id\":\"9d0b952a-a896-4628-bb19-907cd271df43\",\"name\":\"Food\",\"column\":\"a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\"},{\"id\":\"31d7e698-e1d8-414c-9576-2aae112596f7\",\"name\":\"Amount (g)\",\"column\":\"12dd63c3-e674-4092-83d9-65b05b752fd2\"},{\"id\":\"eae230cc-fe9c-4ea6-acbe-8d6bdfb1ab49\",\"name\":\"Calories\",\"column\":\"76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\"},{\"id\":\"65d00ffd-deb5-44ae-9cef-56df91135833\",\"name\":\"Protein (g)\",\"column\":\"3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\"},{\"id\":\"f8f18c29-f069-42c4-9b2e-5a604f6e253a\",\"name\":\"Notes\",\"column\":\"80ad83a9-f38f-4985-8692-136618c2d3be\"}],\"rows\":[\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc\",\"86b42a47-f127-4f01-a376-ce4bcafe1c25\",\"c86de482-fb6a-4b15-91ee-a04092db8a3a\",\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2\"]},{\"id\":\"bd1b7ac3-50d6-447f-8c22-f38b9fb1bdce\",\"name\":\"Units\",\"sheet\":\"4e6254ec-05c2-492c-a4af-b8e939138167\",\"header\":\"bea1b7f3-b9c6-4b75-a1bd-b659d3450961\",\"columns\":[{\"id\":\"3d5462e0-965f-45ce-bac3-c78582617381\",\"name\":\"Unit\",\"column\":\"9343dec4-8f83-4c78-b767-01e4cd4080c3\"},{\"id\":\"fe9475ed-ca3a-4a9e-b439-6add169039e0\",\"name\":\"Grams\",\"column\":\"47d16924-460a-4b80-a051-313cd75ee9bb\"}],\"rows\":[\"8cd15d7a-63d0-4aff-a501-ba3fe74981b1\",\"199ee8eb-9980-4724-a84e-177195b0d03c\",\"ab985272-62db-4daa-8071-48e54e0c7caf\"]},{\"id\":\"b37efd0a-3bf7-4bea-ad88-261d5fad7f4a\",\"name\":\"FoodGroups\",\"sheet\":\"1da6e9d5-e2f0-4e8b-bc1e-3b6b9e65e53f\",\"header\":\"35ee4457-acec-4372-85f7-d68b63e646f6\",\"columns\":[{\"id\":\"f9a25177-502e-49ff-9f04-c737dc27797b\",\"name\":\"Group\",\"column\":\"471938e1-0e19-4896-9cc7-a1765c9ff52d\"},{\"id\":\"7d0cadb1-6b06-47a5-a5ff-f875fb5ad0c3\",\"name\":\"Example\",\"column\":\"10d6ada8-e31d-4f26-b968-508a618b0af4\"}],\"rows\":[\"bbf9e52d-b74c-4130-a5a6-34df02549245\",\"b0f1aefd-f7f7-4f1a-8b43-1506291d3b89\",\"bc7b8fce-7555-4f88-bd84-62d52f9ca623\"]}],\"names\":[],\"pickerSources\":{}}"
Received: "{\"schema\":1,\"id\":\"971c5f04-f81b-4a18-a494-c15183c50846\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"9c7a858b-a8e7-42d1-ab85-d581af1c718a\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"05284a54-d640-4670-a385-65b0b056e551\",\"label\":\"A\",\"width\":145},{\"id\":\"dbf060d9-ca14-41ab-8c82-bea7c23f0a59\",\"label\":\"B\",\"width\":145},{\"id\":\"313ea9f3-8398-4eb7-acc9-f002f4886adf\",\"label\":\"C\",\"width\":145},{\"id\":\"4d2f567e-2011-4bd6-a7df-f195aff97ace\",\"label\":\"D\",\"width\":145},{\"id\":\"45de532a-c737-47ae-ba51-661658a7ceb0\",\"label\":\"E\",\"width\":145},{\"id\":\"dd07c285-601e-470e-be7a-65a8afc4c826\",\"label\":\"F\",\"width\":145},{\"id\":\"f56da58c-00dc-49ce-9e44-7397c11f4579\",\"label\":\"G\",\"width\":145},{\"id\":\"e1818182-6e11-4413-a9d2-8c9312a17c1f\",\"label\":\"H\",\"width\":145},{\"id\":\"cf2799f7-aac3-497e-a363-70a18b4c626a\",\"label\":\"I\",\"width\":145},{\"id\":\"174ecf47-05e2-41ff-a1ba-135b43d45695\",\"label\":\"J\",\"width\":145},{\"id\":\"35b5d5a5-f9ed-4361-bd21-6a7a4a9bfd7b\",\"label\":\"K\",\"width\":145},{\"id\":\"8d5d57bb-ae1d-4b81-83a0-af49bef3249a\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"cbd4310e-b345-44d7-887c-3cafd2c119a6\"},{\"id\":\"7bc2f08c-ab29-4e08-af21-eab8105e9d99\"},{\"id\":\"743ab22f-a73b-45f8-a74d-231aff7dc885\"},{\"id\":\"1f2d42b1-17aa-4e38-aee9-b3e98873341a\"},{\"id\":\"7eb96839-9643-4601-9c97-f6e51737d40f\"},{\"id\":\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54\"},{\"id\":\"811a272e-fb34-4c8f-b1ac-751204513f8e\"},{\"id\":\"70437052-175f-439a-a1e2-a99f667b519c\"},{\"id\":\"b63dc146-ae6e-4724-9a69-e395f6631c18\"},{\"id\":\"6b736af4-78f6-437e-a56a-5204126bbb25\"},{\"id\":\"417cd8ce-5f63-434b-9587-e8d7dca4150d\"},{\"id\":\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487\"},{\"id\":\"278d2b7d-ac0e-41d9-a419-51ef08004d0d\"},{\"id\":\"5e752a25-10ba-451d-81c9-d253a7e46cc5\"},{\"id\":\"36be3c33-d971-48d7-8af7-07729bcf6c23\"},{\"id\":\"68c3d815-949c-4f56-a9dd-ba4cfce687b0\"},{\"id\":\"6e730560-0827-4a62-ae3c-a099f4612296\"},{\"id\":\"de78d36f-25aa-45ee-b04f-e91dbfd9f52c\"},{\"id\":\"23613465-5532-4145-8da9-87a5e7b24896\"},{\"id\":\"c9fb0913-7474-45ea-93de-d2effbd876f6\"},{\"id\":\"372349b0-dd08-491b-9401-65918a5f8042\"},{\"id\":\"35c047ed-9024-4469-a30a-19131c1478c7\"},{\"id\":\"2e1cf06b-100a-4506-a44a-7d86ea51c7fb\"},{\"id\":\"c0c7fa5f-20cc-4422-a282-1f0e2f2de9fd\"},{\"id\":\"83ab1122-90e4-4c30-a27c-bc3942a58e95\"},{\"id\":\"a9716d5f-63e8-4c5a-9d4d-46e0a8c7d110\"},{\"id\":\"715559ae-abac-4800-8ef5-131b3e9225d2\"},{\"id\":\"12072b12-da9d-4717-8d65-9c35c35e1172\"},{\"id\":\"13c4fc7b-1107-46ff-98fa-7e37a73e32a2\"},{\"id\":\"5c95fa00-a837-474c-b84e-ad18c875a771\"},{\"id\":\"1186a5ce-3a03-4c2d-a7ba-b74695e6e6be\"},{\"id\":\"22a1d2bf-69a6-4231-b5d8-349b95784fa5\"},{\"id\":\"b625030c-2912-450a-96af-ef9c53626dd7\"},{\"id\":\"ba27c4af-291c-45b2-8cda-b2e92186e0de\"},{\"id\":\"aa850a71-42ea-48d6-af8d-10231ae08609\"},{\"id\":\"5f505464-819a-4938-ae79-8b986c0160c8\"},{\"id\":\"4a44306d-cb55-4e8b-851b-1b8791ac8b84\"},{\"id\":\"03a4aab5-9cc6-48eb-8ce9-9e21c800ec02\"},{\"id\":\"54e2dba0-d9e1-4708-ac3a-0882578543ff\"},{\"id\":\"c4cd92a8-5a5b-44ff-b35f-3c4358bc08d1\"},{\"id\":\"0a634589-adff-4b20-9652-039bdcdeffa1\"},{\"id\":\"9552a24e-c68d-43f4-bf9f-6e8c8cf28783\"},{\"id\":\"5e051143-db3f-4f36-a25d-3f165360ab21\"},{\"id\":\"06bb0f1f-790b-4733-a63b-d153cf52464b\"},{\"id\":\"8f3368a8-97bc-4e9a-85b9-af47965c0d39\"},{\"id\":\"2e88ccb7-4124-487f-a914-6073e663195d\"},{\"id\":\"61cb34e1-a842-4eb8-9e39-29315f6f0258\"},{\"id\":\"605aa678-9f25-4988-8f97-7fd2ec4539e0\"},{\"id\":\"a57619b1-6830-4b3e-87cd-f832308e4d36\"},{\"id\":\"aa629207-469e-4779-adcb-da3dfd7a25ba\"},{\"id\":\"9e694e37-3510-4afa-85b8-0d722130b148\"},{\"id\":\"1a052509-f149-4486-87c0-8da9c74c1d5b\"},{\"id\":\"edc46335-b851-4745-9115-69562708b5c3\"},{\"id\":\"b0550cf3-5b85-4181-9ffe-49f3d41a065d\"},{\"id\":\"aa3547b3-ae09-4079-b589-81597ce0db39\"},{\"id\":\"ba48b640-4649-429a-bfbf-64ee15f3629a\"},{\"id\":\"0e237e7d-62b4-4540-bfbd-3000ce583314\"},{\"id\":\"87cb82e1-8cc7-4530-ba13-b1e0c9d76383\"},{\"id\":\"00f65183-45ea-4faa-bc6f-068594c307b9\"},{\"id\":\"e06cf181-7922-4e1e-96e9-aa60b39a97c0\"},{\"id\":\"d274e9c3-7b6d-410e-8493-d10b3a3879aa\"},{\"id\":\"3af4cc72-2a14-4ad1-8992-0961a0c3e85f\"},{\"id\":\"bb059794-b751-444b-8db9-1d1fc8640ca0\"},{\"id\":\"5681ad44-8405-41f7-b2d3-9879ee099a2c\"},{\"id\":\"6628e97a-bf9f-4db9-9db5-934fb83e282b\"},{\"id\":\"94a85e26-53af-4504-b67a-165af3a92a9d\"},{\"id\":\"35dd1849-b730-477f-adb8-5d62e3a19644\"},{\"id\":\"464ebf2f-7e52-4ec9-8464-e9c41a3b2d9c\"},{\"id\":\"40257953-50fb-4cfd-af6f-4aa6bad73151\"},{\"id\":\"994fe147-1af4-4cd3-8b7d-1f9278db71d3\"},{\"id\":\"1c13adef-a23c-4a27-98a7-f0059057d3cc\"},{\"id\":\"47312efb-0002-43c4-962e-03f0483ff9f2\"},{\"id\":\"844fee52-72b2-4e7b-a190-912a4e5cd6d8\"},{\"id\":\"9ae6d23b-f632-475d-9667-9a2e618a7e00\"},{\"id\":\"9c08005a-bad2-47bb-b288-67f94263efd5\"},{\"id\":\"88919208-8030-4c32-aab6-47d94f157015\"},{\"id\":\"f966fdae-0a61-4ec8-8f9f-05c8b6f060ec\"},{\"id\":\"1567d22f-0b0e-4ef6-a6fe-b0a439f78da3\"},{\"id\":\"52b84a2e-1ed3-45e4-89e4-4d2e65d5da3f\"},{\"id\":\"999a601e-4c16-4f63-be8b-ee6ebf4fdf7c\"}],\"cells\":{\"cbd4310e-b345-44d7-887c-3cafd2c119a6:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Ingredient\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":\"Serving (g)\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":\"Calories (kcal)\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":\"Protein (g)\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"Conversion Unit\"},\"cbd4310e-b345-44d7-887c-3cafd2c119a6:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"value\":\"Calories per g\"},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Rolled oats\"},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":40},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":150},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":5},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"cup\"},\"7bc2f08c-ab29-4e08-af21-eab8105e9d99:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"743ab22f-a73b-45f8-a74d-231aff7dc885:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Greek yogurt\"},\"743ab22f-a73b-45f8-a74d-231aff7dc885:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":170},\"743ab22f-a73b-45f8-a74d-231aff7dc885:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":100},\"743ab22f-a73b-45f8-a74d-231aff7dc885:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":17},\"743ab22f-a73b-45f8-a74d-231aff7dc885:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"tub\"},\"743ab22f-a73b-45f8-a74d-231aff7dc885:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Blueberries\"},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":57},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":0.7},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"1f2d42b1-17aa-4e38-aee9-b3e98873341a:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"7eb96839-9643-4601-9c97-f6e51737d40f:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Red lentils\"},\"7eb96839-9643-4601-9c97-f6e51737d40f:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"7eb96839-9643-4601-9c97-f6e51737d40f:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":116},\"7eb96839-9643-4601-9c97-f6e51737d40f:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":9},\"7eb96839-9643-4601-9c97-f6e51737d40f:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"7eb96839-9643-4601-9c97-f6e51737d40f:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Brown rice\"},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":123},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":2.7},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"811a272e-fb34-4c8f-b1ac-751204513f8e:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Chickpeas\"},\"811a272e-fb34-4c8f-b1ac-751204513f8e:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"811a272e-fb34-4c8f-b1ac-751204513f8e:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":164},\"811a272e-fb34-4c8f-b1ac-751204513f8e:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":8.9},\"811a272e-fb34-4c8f-b1ac-751204513f8e:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"811a272e-fb34-4c8f-b1ac-751204513f8e:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"70437052-175f-439a-a1e2-a99f667b519c:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Baby spinach\"},\"70437052-175f-439a-a1e2-a99f667b519c:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":30},\"70437052-175f-439a-a1e2-a99f667b519c:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":7},\"70437052-175f-439a-a1e2-a99f667b519c:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":0.9},\"70437052-175f-439a-a1e2-a99f667b519c:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"cup\"},\"70437052-175f-439a-a1e2-a99f667b519c:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"b63dc146-ae6e-4724-9a69-e395f6631c18:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Salmon\"},\"b63dc146-ae6e-4724-9a69-e395f6631c18:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"b63dc146-ae6e-4724-9a69-e395f6631c18:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":208},\"b63dc146-ae6e-4724-9a69-e395f6631c18:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":20},\"b63dc146-ae6e-4724-9a69-e395f6631c18:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"b63dc146-ae6e-4724-9a69-e395f6631c18:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6b736af4-78f6-437e-a56a-5204126bbb25:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Avocado\"},\"6b736af4-78f6-437e-a56a-5204126bbb25:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"6b736af4-78f6-437e-a56a-5204126bbb25:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":160},\"6b736af4-78f6-437e-a56a-5204126bbb25:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":2},\"6b736af4-78f6-437e-a56a-5204126bbb25:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"6b736af4-78f6-437e-a56a-5204126bbb25:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Olive oil\"},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":14},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":119},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":0},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"tbsp\"},\"417cd8ce-5f63-434b-9587-e8d7dca4150d:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Egg\"},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":50},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":72},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":6.3},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"each\"},\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Tofu\"},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:dbf060d9-ca14-41ab-8c82-bea7c23f0a59\":{\"value\":100},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:313ea9f3-8398-4eb7-acc9-f002f4886adf\":{\"value\":144},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:4d2f567e-2011-4bd6-a7df-f195aff97ace\":{\"value\":17},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:45de532a-c737-47ae-ba51-661658a7ceb0\":{\"value\":\"g\"},\"278d2b7d-ac0e-41d9-a419-51ef08004d0d:dd07c285-601e-470e-be7a-65a8afc4c826\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"columns\":[\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"5e752a25-10ba-451d-81c9-d253a7e46cc5:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Demo imported ingredients 1\"},\"36be3c33-d971-48d7-8af7-07729bcf6c23:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Demo imported ingredients 2\"},\"68c3d815-949c-4f56-a9dd-ba4cfce687b0:05284a54-d640-4670-a385-65b0b056e551\":{\"value\":\"Demo imported ingredients 3\"}},\"groups\":[],\"validations\":[]},{\"id\":\"15b2cd07-231d-4704-9930-b9c042e036ff\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"7228400f-295a-4d14-bf5b-bd9b8e8d27eb\",\"label\":\"A\",\"width\":145},{\"id\":\"f79ef98b-1812-48f5-82cc-c28641a6c62e\",\"label\":\"B\",\"width\":145},{\"id\":\"aa95aa72-d4f7-441e-93ff-98ce338ec06f\",\"label\":\"C\",\"width\":145},{\"id\":\"4d5f9d84-5ae9-4319-8fee-da9d64963ae6\",\"label\":\"D\",\"width\":145},{\"id\":\"a9581146-88fd-46a7-9576-10e5ecad94e6\",\"label\":\"E\",\"width\":145},{\"id\":\"213c6c56-d482-4d51-9851-36341d65ece1\",\"label\":\"F\",\"width\":145},{\"id\":\"dbf59e6c-7e8e-43b3-b2b4-0f7eceb0c206\",\"label\":\"G\",\"width\":145},{\"id\":\"e9718a52-8c1e-4199-83bd-91d03b18e9c2\",\"label\":\"H\",\"width\":145},{\"id\":\"0fa0527b-db80-4370-baec-eac54aadb91b\",\"label\":\"I\",\"width\":145},{\"id\":\"207fa669-44a2-49f0-8475-ad1a71383912\",\"label\":\"J\",\"width\":145},{\"id\":\"d808a53c-2e20-4a9f-af12-f6e7307b16c8\",\"label\":\"K\",\"width\":145},{\"id\":\"d3ee88dc-27be-428b-9edd-c388954a9bea\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"ca531c39-b612-4e54-8f3c-971b4a8a040f\"},{\"id\":\"34227615-7684-418a-8cb9-fdcc58c1c7e2\"},{\"id\":\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d\"},{\"id\":\"bf8325a2-191f-40ff-9e90-cd0e9a143e67\"},{\"id\":\"895fee2a-597e-4366-adfd-abd8f7fef7e5\"},{\"id\":\"358085c0-b2fe-4a30-b2fe-f65a7225966a\"},{\"id\":\"94f6e86c-f88d-4886-a37c-c9045375f0c9\"},{\"id\":\"72a2c2ae-125e-4de6-b948-8405dbdb3031\"},{\"id\":\"21eae1de-2b91-45cf-b6c8-35ce68d68550\"},{\"id\":\"f92817a2-7442-48c3-a163-bfe56d3b8400\"},{\"id\":\"0a2ff836-6258-4297-92dd-460778885820\"},{\"id\":\"3ac91401-1324-40e2-b2bf-4713edc9183e\"},{\"id\":\"8a5a03d8-d6b2-4297-8bd2-f45ba493254d\"},{\"id\":\"1703fa5f-f780-450d-bce6-fd91d60bac24\"},{\"id\":\"463da70a-0cd7-46b9-8b2a-3ba17bac7128\"},{\"id\":\"97b14837-d01e-45f8-a6a9-1bc0dd286d50\"},{\"id\":\"45db993a-5af6-4d93-a2f7-4ab56bf430e5\"},{\"id\":\"809b60d3-3c06-4ceb-b5d6-288c6f305d40\"},{\"id\":\"1d283e39-b06b-4f6c-9d0b-f5007a9f5dbd\"},{\"id\":\"199315df-350b-49ad-bca5-d0b26faa1f8b\"},{\"id\":\"b584e38f-98c5-4f64-95b2-f529c66434ef\"},{\"id\":\"e859d210-1026-42c3-a291-82f10fcb8d63\"},{\"id\":\"a47d8037-13cc-4343-b287-ebdbbaef1ae0\"},{\"id\":\"dbb9fa0d-e2f4-4186-b618-d162d18689ed\"},{\"id\":\"f69b4d40-f94a-4e48-805b-7b9afa611ec1\"},{\"id\":\"643b6864-dcef-4ac7-9172-c7a88be4439e\"},{\"id\":\"6dde3415-6d54-441e-9082-00d521b2721a\"},{\"id\":\"e4e599ed-5bda-4afc-b25f-4b8d5256fd04\"},{\"id\":\"7b4ef115-6447-4fa5-9e23-aad7046c33b4\"},{\"id\":\"5fddc240-85b8-4a90-a1b9-3ac55386cb15\"},{\"id\":\"bc6a5689-9ab0-481a-8bde-88ef3f060993\"},{\"id\":\"c0c3df3c-128d-404a-bd8b-3dfa901d4552\"},{\"id\":\"92d631f0-2dcf-47db-b542-3122539af1c7\"},{\"id\":\"9fcbe3cf-ea2e-4ae0-84e6-2bd2a8d4206b\"},{\"id\":\"797a5af8-a8d2-4536-9bd1-ff21fead4ef5\"},{\"id\":\"6aa32b43-abf4-4dc1-984a-a00e473fae49\"},{\"id\":\"8d6d3bc4-c9a2-4543-8844-b8a28f5ac90f\"},{\"id\":\"443d915d-0234-473b-a904-4ded61dd1e52\"},{\"id\":\"0c96e376-b689-4a21-9c38-7bd60b7fc988\"},{\"id\":\"e563cbdf-ccb6-426c-9620-d5a4e416df32\"},{\"id\":\"1241431a-d54c-4ad8-9c6f-25b55a1b9452\"},{\"id\":\"51c78ecb-2799-4ca7-b53e-c619ae6ab0b4\"},{\"id\":\"cc454042-1910-4805-828b-2a37c1c84067\"},{\"id\":\"d96e3d5e-0b86-4cab-bd70-3d3bc8f9fbe8\"},{\"id\":\"121c62a1-8413-404c-9908-ce76f587c4f6\"},{\"id\":\"ec7bbbb2-0ba1-478f-878a-40659c02fd00\"},{\"id\":\"c63d5971-d0f4-48ea-b58d-210650e46104\"},{\"id\":\"1890a86e-85cf-4eae-8003-a6100bccab14\"},{\"id\":\"6818e642-dafd-48fc-9aa9-404fa20fc48a\"},{\"id\":\"5a4c0705-3395-45e7-b05a-a8115c88c108\"},{\"id\":\"9dd9df90-17ac-4a85-8837-5c7d4d17ddee\"},{\"id\":\"a68ce758-f709-4aa7-854c-1b20e4aa0460\"},{\"id\":\"631e3c98-17fb-4a21-8095-5e9caf1c5c35\"},{\"id\":\"a77706a6-1a8b-47cb-8046-ca08477118bb\"},{\"id\":\"1423e8e0-3be8-4740-8036-e0bf8fc16aba\"},{\"id\":\"7d39c09a-21a5-49b6-8d6b-76d3fec6cf35\"},{\"id\":\"373c685f-6ab6-42b9-9cc2-7e37e61bc90d\"},{\"id\":\"f59800f1-7845-482f-8307-4485a993876d\"},{\"id\":\"ecb17e02-40aa-4def-b860-07dacd8ce9fb\"},{\"id\":\"8c093891-bd53-4885-96de-656b796b98ad\"},{\"id\":\"6b815be0-42eb-4d14-aeb5-176e122fa211\"},{\"id\":\"80ad5e3b-05a9-4961-b928-cf665b067621\"},{\"id\":\"5909849b-4034-4aa4-a695-01adcade4bf2\"},{\"id\":\"9c55a5f9-2741-4291-adc5-ca63de876436\"},{\"id\":\"4246bd1b-bcbf-4e5e-8807-d02fee79fcfd\"},{\"id\":\"26e1d909-fa50-4f91-a2c9-79c382153793\"},{\"id\":\"d9746066-f4e4-4285-9964-29959caa538c\"},{\"id\":\"070975e1-a892-4c44-9937-1f4b963b36ae\"},{\"id\":\"6a69dc55-5952-4ea7-b030-df0f46f3e4b0\"},{\"id\":\"2f12e314-d4a8-456a-a3bc-a30a18a8fb19\"},{\"id\":\"2f2d9104-24d7-4028-9abc-42e5881969b7\"},{\"id\":\"b6aa1cd0-5eb3-4618-bcc1-3bddd56f9171\"},{\"id\":\"4198403f-4d80-4bcc-abfc-f8b35f63f371\"},{\"id\":\"cd22bfe5-13c4-459e-a9d9-b5dea38ead7c\"},{\"id\":\"d673f9a3-fd2c-4518-9079-5dc43487b4d8\"},{\"id\":\"27d7e2b8-4e64-4416-ac77-1b7f76a9192a\"},{\"id\":\"fd7238f3-8e4c-4ba7-bf89-3e614138b1f2\"},{\"id\":\"927a3a5f-9e3e-4671-8146-8bb81d4e8da1\"},{\"id\":\"afa5f660-b367-4418-9c7f-e21569fdc95e\"},{\"id\":\"a855cdae-6177-450a-b7cd-554dc9499fa1\"},{\"id\":\"8dfb0de5-8ae1-4cfe-aae5-dce7467bcec6\"},{\"id\":\"b62e26f7-f9f7-4dcb-bd37-6ed8f482b160\"},{\"id\":\"2f1f88cb-50f8-40be-8e18-8459701bc112\"},{\"id\":\"4108ec35-2dee-4ba7-91e2-19874ef8e89c\"},{\"id\":\"4e755737-a100-4a00-8907-25c8688727f3\"},{\"id\":\"943791cd-d55c-4a2d-94e4-10c72232acbf\"},{\"id\":\"eafe3968-3196-4325-b20c-d5e6b4927f6f\"},{\"id\":\"9b286afb-2ef8-4b7a-a168-4aa27686ccd0\"},{\"id\":\"8acc5ccd-1770-4848-bf29-5385549fae06\"},{\"id\":\"1e67afe5-00e3-4ef5-8542-2452fc0ac326\"},{\"id\":\"76072401-94cc-4ae9-8cf4-75090ddb1565\"},{\"id\":\"47580a62-7a77-43f5-9072-a2f9eeb906b9\"},{\"id\":\"cf3a351d-80f7-4637-82cc-6c502cdacb8c\"},{\"id\":\"e9c986d6-775d-4893-b73d-1729d272db80\"},{\"id\":\"4c88feb6-13d3-461f-ab9e-52ec8151ab50\"},{\"id\":\"4d5a63bb-ee31-49fd-a2ec-d127a9b21ae0\"},{\"id\":\"d711e181-f769-4b7f-ae83-09e56a130a4a\"},{\"id\":\"5e4324d2-b995-4fd5-97d6-dbcc4899d044\"},{\"id\":\"80fde2d7-bd7e-4051-9c36-db16d45cffb2\"},{\"id\":\"3206bc49-8865-4eb3-80b9-a86133d07f64\"}],\"cells\":{\"ca531c39-b612-4e54-8f3c-971b4a8a040f:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Meal\"},\"ca531c39-b612-4e54-8f3c-971b4a8a040f:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Ingredient\"},\"ca531c39-b612-4e54-8f3c-971b4a8a040f:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":\"Amount (g)\"},\"ca531c39-b612-4e54-8f3c-971b4a8a040f:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":\"Calories\"},\"ca531c39-b612-4e54-8f3c-971b4a8a040f:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Notes\"},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Blueberry breakfast\"},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Rolled oats\"},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":60},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":225},\"34227615-7684-418a-8cb9-fdcc58c1c7e2:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Photo: breakfast-demo.png\"},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Blueberry breakfast\"},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Greek yogurt\"},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":170},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":100},\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"High-protein breakfast\"},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Blueberry breakfast\"},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Blueberries\"},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":80},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":46},\"bf8325a2-191f-40ff-9e90-cd0e9a143e67:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Fresh fruit\"},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Lentil bowl\"},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Red lentils\"},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":180},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":209},\"895fee2a-597e-4366-adfd-abd8f7fef7e5:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Batch cooked\"},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Lentil bowl\"},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Baby spinach\"},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":30},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":7},\"358085c0-b2fe-4a30-b2fe-f65a7225966a:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Add after cooking\"},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:7228400f-295a-4d14-bf5b-bd9b8e8d27eb\":{\"value\":\"Salmon rice bowl\"},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:f79ef98b-1812-48f5-82cc-c28641a6c62e\":{\"value\":\"Salmon\"},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:aa95aa72-d4f7-441e-93ff-98ce338ec06f\":{\"value\":150},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:4d5f9d84-5ae9-4319-8fee-da9d64963ae6\":{\"value\":312},\"94f6e86c-f88d-4886-a37c-c9045375f0c9:a9581146-88fd-46a7-9576-10e5ecad94e6\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"1b6b89aa-6ecd-4203-a123-88649236afb3\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"c1d8c057-e6f3-4706-a4ef-58e67d3d6577\",\"label\":\"A\",\"width\":145},{\"id\":\"a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\",\"label\":\"B\",\"width\":145},{\"id\":\"12dd63c3-e674-4092-83d9-65b05b752fd2\",\"label\":\"C\",\"width\":145},{\"id\":\"76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\",\"label\":\"D\",\"width\":145},{\"id\":\"3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\",\"label\":\"E\",\"width\":145},{\"id\":\"80ad83a9-f38f-4985-8692-136618c2d3be\",\"label\":\"F\",\"width\":145},{\"id\":\"f7c02e20-e42e-4e9b-8044-3d24d4d16efb\",\"label\":\"G\",\"width\":145},{\"id\":\"b54e3d4a-b984-4101-bd42-a55473d3800e\",\"label\":\"H\",\"width\":145},{\"id\":\"9dbeb3e5-ce74-46c0-9080-941a9e7833b8\",\"label\":\"I\",\"width\":145},{\"id\":\"da6d42ca-d8a4-43ba-9380-5830948cca95\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648\"},{\"id\":\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc\"},{\"id\":\"86b42a47-f127-4f01-a376-ce4bcafe1c25\"},{\"id\":\"c86de482-fb6a-4b15-91ee-a04092db8a3a\"},{\"id\":\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2\"},{\"id\":\"b9b9c2be-c7a5-41af-a532-c7e92789dfe2\"},{\"id\":\"2e328e13-a8f9-4c10-9d34-50c6f38714d1\"},{\"id\":\"c8e33781-8b75-4e9f-9e40-194b572f8978\"},{\"id\":\"68bb978d-20ed-44f7-8fe9-aa639cc9656c\"},{\"id\":\"c62d1d51-e4f2-46bf-a6b4-2baf0d54401e\"},{\"id\":\"b23864d0-bbde-42da-bb74-fff0f949d684\"},{\"id\":\"f3ed9b34-1af7-4dfb-bac8-35ea7ea07605\"},{\"id\":\"4103c21a-ad4f-40d1-a080-c48cd62e40c9\"},{\"id\":\"cc2469dd-f708-43d2-9fa6-5fcbd6167b8f\"},{\"id\":\"9d429c85-cc40-4561-ab29-a85afd6a1941\"},{\"id\":\"fd352381-5139-434d-b4ad-12cec39f4d11\"},{\"id\":\"f38c6885-e7cc-4d32-a640-573cbbd09267\"},{\"id\":\"677f7726-ba45-4199-b31e-44a14eb0b961\"},{\"id\":\"ead3464c-c1b3-487f-ad52-4b55123f2b3a\"},{\"id\":\"adaff181-7505-4cb2-b422-24536730d479\"},{\"id\":\"dd3ab2d6-7971-4d2c-8a4e-521126dd7c1d\"},{\"id\":\"212c6f0f-3bd7-43a5-8294-ed93b985f5af\"},{\"id\":\"95a04c8c-bfb6-4dfb-95c3-d196ddc8d1f0\"},{\"id\":\"cb60dd73-d555-4b28-9440-12075eb38171\"},{\"id\":\"377d6623-599a-4312-839c-4a582ffad1bf\"},{\"id\":\"c80905e2-556a-410c-8af5-17457a649b33\"},{\"id\":\"783b4294-e1c1-40db-999b-331e0a1d4c79\"},{\"id\":\"d8ca5e68-de04-4799-99a2-933cc8567191\"},{\"id\":\"aebd4548-396b-42a8-8adc-eab3a2363896\"},{\"id\":\"1cc22ada-bc74-4bdd-8943-91528ecb871a\"},{\"id\":\"79172fa7-006b-4502-803b-fc5f619e8278\"},{\"id\":\"0fd86c99-7c91-4f41-b985-30befd7d36f5\"},{\"id\":\"78fb28e3-a6ea-4751-aef2-18e3fbb52da0\"},{\"id\":\"e248b157-618d-4a5c-88f0-b4cfda990a77\"},{\"id\":\"87cdb2ac-78bd-4223-8821-a6d9084f4276\"},{\"id\":\"d2beed49-8395-4119-be99-f8ea8d6601df\"},{\"id\":\"6e664ef7-fe88-45a1-8b62-2b1c025d015f\"},{\"id\":\"4a28a7e9-bad6-4c54-9f06-31beb91d9f00\"},{\"id\":\"8db4f166-a124-49d1-afaa-31068fd8ea0f\"},{\"id\":\"88207e92-4caa-46e1-86f9-bf40b4e0923f\"},{\"id\":\"392ac95a-e2aa-448e-ad02-67d54deff5bd\"},{\"id\":\"fc6e052c-33e0-4762-a7d3-442d3d56aff2\"},{\"id\":\"55b1ce56-b5cb-471b-9841-3a587cc38ad4\"},{\"id\":\"a32da142-2e3f-48be-a87a-c6a5e3e3752c\"},{\"id\":\"97a92a6f-a373-48a0-b9a2-3eacacea2751\"},{\"id\":\"68455493-99ba-4ce6-88dd-879c756a8e98\"},{\"id\":\"30d322f6-c1d9-4283-8336-d7ba1733fb31\"},{\"id\":\"5f8cb401-bf80-4992-9cde-2b1e1f7aa1d9\"},{\"id\":\"d4c4e5b5-40e5-4755-8d4d-22ef464db430\"},{\"id\":\"ad8ae8a6-5994-4e24-83fc-76db9a0fa905\"},{\"id\":\"a1c6fd95-dc17-4bda-a916-41e2817ff440\"},{\"id\":\"4f32ad06-ba66-483c-bff8-6fcd0b5aa996\"},{\"id\":\"79094717-bacb-445c-b142-bd76bdb6bd10\"},{\"id\":\"c5f338fc-b3f8-4876-9ae7-e5b561e61fdc\"},{\"id\":\"68ddf2d8-7bca-4658-b3e2-be002917fec8\"},{\"id\":\"2d8445c1-502d-42f0-ab5c-379283b02d44\"},{\"id\":\"82f89d18-8f90-4f97-914e-4585b06ca84c\"},{\"id\":\"4c155014-ed7e-42d6-9be3-40ab366469d8\"},{\"id\":\"a849d5dd-35a6-4d6b-82aa-416bc98604ed\"},{\"id\":\"a2d84a8f-6f29-4f3d-aaca-ec50dcbbe479\"},{\"id\":\"631705c5-8a7c-4ea6-a040-7f49a5f697e2\"},{\"id\":\"6a0077f7-d1cc-4238-b811-2e873f583064\"},{\"id\":\"feea86c7-52d5-49bf-b3ca-c9544a1d62c8\"},{\"id\":\"4e18c2b3-a909-45d8-8c4c-8dcb5acb088d\"},{\"id\":\"2f129467-7d56-4422-932d-6e5e92d2aa0d\"},{\"id\":\"16d6ed08-7cb0-4966-ae00-b54e2162bcf1\"},{\"id\":\"06c7c110-2047-4f74-ba35-f4c77e2569f9\"},{\"id\":\"56bcac01-f018-4c78-a746-f5389c7512c4\"},{\"id\":\"7b8f6654-0d5c-41db-9904-53254a026e55\"},{\"id\":\"42ed1b67-3b43-4e3c-883a-82faffd1443a\"},{\"id\":\"9bfcf333-4659-4bc4-906b-17cb44487d8a\"},{\"id\":\"76968652-d5f4-4883-9540-26ce68b12f97\"},{\"id\":\"0a5f460f-817c-4c04-87d1-699d791dff0c\"},{\"id\":\"587dfb24-8484-450a-a905-01c78846e409\"},{\"id\":\"b4d6c2e4-63a0-4353-bb6e-bc23a6ad5fd2\"},{\"id\":\"f9880cdb-88f1-4078-b9c9-ff697938b5d2\"},{\"id\":\"a320d356-ba0f-4e19-8905-2bb32995fd23\"},{\"id\":\"d73cba68-a0c2-47ee-9df3-22f68ee1f70f\"},{\"id\":\"9b814572-b8e8-4966-a14c-8c474b9f96e8\"},{\"id\":\"5abf3bf1-415d-4c91-8641-7e1652ce8694\"}],\"cells\":{\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"Date\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Food\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":\"Amount (g)\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":\"Calories\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":\"Protein (g)\"},\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Notes\"},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"2026-11-28\"},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Blueberry breakfast\"},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":310},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":371},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":23},\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Breakfast\"},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"2026-11-28\"},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Lentil bowl\"},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":210},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":216},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":17},\"86b42a47-f127-4f01-a376-ce4bcafe1c25:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Lunch\"},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"2026-11-27\"},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Salmon rice bowl\"},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":350},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":558},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":35},\"c86de482-fb6a-4b15-91ee-a04092db8a3a:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Dinner\"},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:c1d8c057-e6f3-4706-a4ef-58e67d3d6577\":{\"value\":\"2026-11-27\"},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\":{\"value\":\"Greek yogurt\"},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:12dd63c3-e674-4092-83d9-65b05b752fd2\":{\"value\":170},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\":{\"value\":100},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\":{\"value\":17},\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2:80ad83a9-f38f-4985-8692-136618c2d3be\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"2ca5a55f-cd69-4ea0-910d-bc287d4c71fb\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"1c64de23-a2ec-49d6-8657-4d8c5767b093\",\"label\":\"A\",\"width\":145},{\"id\":\"5e1f4ea7-8f52-448f-a301-e0f92ca85b5e\",\"label\":\"B\",\"width\":145},{\"id\":\"e191ba22-34bd-4470-b65a-47a2c5a67616\",\"label\":\"C\",\"width\":145},{\"id\":\"e3894dcf-1b98-40fa-a6e6-2cb62978e38e\",\"label\":\"D\",\"width\":145},{\"id\":\"91bf056a-96a2-4ba7-ab8a-c66fe687044b\",\"label\":\"E\",\"width\":145},{\"id\":\"7ae0e2df-3616-4dd4-b44a-4a7cbcc9fee7\",\"label\":\"F\",\"width\":145},{\"id\":\"1a73ec2c-faa5-470d-829f-6c1290df4b39\",\"label\":\"G\",\"width\":145},{\"id\":\"ba751a8f-beff-4210-8a05-4dc3760bfd9d\",\"label\":\"H\",\"width\":145},{\"id\":\"c0a0d374-6ec3-4144-8b45-6688e8bdd80f\",\"label\":\"I\",\"width\":145},{\"id\":\"83d4efbc-c8d5-4789-affd-d009b94f4e90\",\"label\":\"J\",\"width\":145},{\"id\":\"766a328b-986f-4a06-a7e5-ae486569de1f\",\"label\":\"K\",\"width\":145},{\"id\":\"5e0556bc-7142-4a74-996e-dde9a6350b56\",\"label\":\"L\",\"width\":145},{\"id\":\"95d46cc6-f880-430c-b8b9-06fd1b07b33e\",\"label\":\"M\",\"width\":145},{\"id\":\"9be7afd0-a8f4-4dd9-9126-2c715d951cda\",\"label\":\"N\",\"width\":145},{\"id\":\"de9141a2-dec4-458f-adbc-b9868c3db663\",\"label\":\"O\",\"width\":145},{\"id\":\"8fae9ba5-94f8-4f68-9060-cc12b45809e0\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"f22ceeae-4f4e-46d6-81ac-aa48799ace38\"},{\"id\":\"bf0dee37-d3c8-4fd0-a358-5b17c5b459f8\"},{\"id\":\"05ec4f5c-78e4-4a55-a258-4a7e7fc116d5\"},{\"id\":\"16df29bc-f149-4e12-9992-8024017d1af4\"},{\"id\":\"99ed8712-420a-4f6e-be50-da9a36b0a3b1\"},{\"id\":\"f05fcce9-9741-48b6-b377-2fb198f44501\"},{\"id\":\"9fd5b035-876e-44a6-958d-53d55d7034c7\"},{\"id\":\"2a56f71f-5e5c-4cbf-8406-db05b9d33db7\"},{\"id\":\"25522bc1-109d-44f6-bfd4-b32da81471d6\"},{\"id\":\"c99bf4d6-bb66-467d-9173-f4cc99dbd068\"},{\"id\":\"c1eb552a-4c43-43bd-b98a-35fc3af5d2db\"},{\"id\":\"a58bcd7f-2a93-438a-88e3-d2c40a49b79b\"},{\"id\":\"5dd45511-3f44-4425-b940-f10a2cc54242\"},{\"id\":\"93f9f716-f88f-4a49-9088-870a24f9d7c0\"},{\"id\":\"61dbf219-5405-4860-bdd2-5476c783cfe8\"},{\"id\":\"cc208550-796a-428c-8083-72d8727341d8\"},{\"id\":\"093acce5-9a25-4453-a82a-8e8027a8588b\"},{\"id\":\"631d64d0-088f-4388-8e7d-c413e9995b6b\"},{\"id\":\"440afd4f-e18f-4c19-b185-facdc6317d5b\"},{\"id\":\"eecdd4e2-1faa-440a-9f3c-a869fa1502b4\"},{\"id\":\"98c6f3eb-47f2-4cde-a4b8-60fd662f2a9a\"},{\"id\":\"001d06dc-1323-4089-bc99-ba8b480c4e01\"},{\"id\":\"dfda0d8e-8374-47cf-a4e2-2a88de769a1a\"},{\"id\":\"277a5657-b766-408b-af92-c08d43716c7d\"},{\"id\":\"b8cad0f9-fbc0-4806-be77-2dc8527ff222\"},{\"id\":\"ad759cfc-ab80-4944-80f1-ea3f509e6c20\"},{\"id\":\"565a0be7-1816-41a9-a875-16d430d740b5\"},{\"id\":\"1d811605-5ad8-4d14-a150-01ec28a33667\"},{\"id\":\"a5ff8247-6eca-454d-a67d-5601b459ed3d\"},{\"id\":\"2c5a8227-19ef-4d98-8b69-18881b08b5cc\"},{\"id\":\"3100b98b-411b-4c3e-9340-8a9fe536aac4\"},{\"id\":\"849b318e-c0f2-408f-aa27-6a404f10600b\"},{\"id\":\"3c5216b6-6b8e-4979-af7d-e4875397052f\"},{\"id\":\"db2b1a9f-b435-4e6a-9b8f-0c337837ee04\"},{\"id\":\"ff197a36-c8a0-458a-aa9b-a241f85ae1fe\"},{\"id\":\"b31d3b78-4481-4ba0-bbb0-9c0c472709b5\"},{\"id\":\"efd17b8b-f93e-4129-8db4-3a72c16eebf5\"},{\"id\":\"93ddcd0d-e182-439e-b149-596115b06e5f\"},{\"id\":\"709afca1-098d-47de-89c3-b9b50dc8f5b9\"},{\"id\":\"676ae372-08fb-405a-8049-7501d850e105\"},{\"id\":\"6f5024a6-6037-447a-94c6-e05c1c45e92e\"},{\"id\":\"0d5f515d-6ec8-494e-a15e-915e953d5945\"},{\"id\":\"edf56214-4c5f-46b2-afb9-9729bdd6c3fb\"},{\"id\":\"a82fd0f9-e6c8-4b34-a8c4-ac4a719baff9\"},{\"id\":\"07318f7f-cec4-43e6-8e63-f7215134a795\"},{\"id\":\"980cbaa2-cb65-4a6b-856c-afdda42285d6\"},{\"id\":\"2740d0a2-f782-4218-9a47-a5d36d9dd59e\"},{\"id\":\"9f977d9c-3d55-41a5-9183-0a882e9ebdbf\"},{\"id\":\"6fb04e85-eb8f-4de3-aad5-c1ca3668a4a5\"},{\"id\":\"abc77ad7-f668-4ead-b617-59d6fee914ab\"},{\"id\":\"a03daa3e-9940-4c9d-b5eb-69fac162742f\"},{\"id\":\"55701925-307c-4aa8-bda7-73ce775e110b\"},{\"id\":\"9e9c098e-63d9-44af-af32-75b6428385ff\"},{\"id\":\"1066109b-7162-4930-adf2-bde9f04b2b95\"},{\"id\":\"b494eb27-47da-4250-994c-d059d926f699\"},{\"id\":\"b595b07e-5485-4555-b187-1d00a5c7fa71\"},{\"id\":\"cb6a7d08-ee59-471e-b345-4caaea58500f\"},{\"id\":\"152221d1-7edc-43a1-b43a-8991bf5a16e1\"},{\"id\":\"c7fe71fa-5991-41a4-9784-5e01a5a85133\"},{\"id\":\"e6953f08-d427-4913-aa02-5c382c2f9a10\"},{\"id\":\"5cdb568d-53ed-4c0c-9edf-fdee8bf85b53\"},{\"id\":\"a6e948da-9c31-4ca8-bffb-987d8bcf24c4\"},{\"id\":\"75d5f441-3179-4915-abaf-d9bb9978273c\"},{\"id\":\"ac01f7a5-3939-4a27-b3c2-1d64b8be0b58\"},{\"id\":\"6b7b36ec-ac27-4520-8eda-d0149a2c8522\"},{\"id\":\"1a122b3b-b186-4439-86a7-a270558693f0\"},{\"id\":\"ec87b23d-fbec-40e4-9818-64b5c623ff26\"},{\"id\":\"918fc03e-3712-469d-bfad-347deea7b714\"},{\"id\":\"90ce6ad1-a55b-4afb-b645-bd367c32550e\"},{\"id\":\"7ffe3bef-4dcd-4f66-8442-dd11b4217d59\"},{\"id\":\"564bdccf-c282-4f7a-8955-89572152720a\"},{\"id\":\"3d7b010d-4c22-4a96-bc10-fb1afd2fc973\"},{\"id\":\"2e00e647-922d-49fd-b1c3-e62043d68a1b\"},{\"id\":\"5d34d26b-b974-4344-a83d-5aa55d96a727\"},{\"id\":\"5ef67c51-a79b-4c22-aa2f-87413f070a47\"},{\"id\":\"f3bdb148-fce7-43cb-b2b9-3c649c642dd3\"},{\"id\":\"15e5edfb-6bfe-4253-87a4-fed2264b481d\"},{\"id\":\"57b331a5-8bf4-4de1-874c-a8bc29a1631f\"},{\"id\":\"49abd2dc-b851-4d55-ac24-8ec23978b925\"},{\"id\":\"3bc490db-929e-495c-801b-f6fe0c3ca1c5\"},{\"id\":\"5797aa8d-ff40-4cf5-8fb8-f26dd30fb07a\"},{\"id\":\"1230697d-5c13-4b83-9c14-40bed091c118\"},{\"id\":\"13f61052-0d8b-4dbd-9ba2-23d6d9191f8b\"},{\"id\":\"92da3339-eba3-4e25-bcae-483eb4330fda\"},{\"id\":\"f1390ba2-597e-4b64-ba93-15fa0d339429\"},{\"id\":\"a15e30f9-5b18-43af-9697-93c901801106\"},{\"id\":\"1d968ba3-eb5a-44b9-ab9c-5444a3fd8b75\"},{\"id\":\"bd5e0443-f920-4c8e-b228-3391ebcea456\"},{\"id\":\"aade8a08-4dfb-4c06-8e29-fbac123e848f\"},{\"id\":\"b9a0e89d-1c2b-4fa0-9f92-9c38d20ba4e3\"},{\"id\":\"8e6c4c45-75bf-4073-91e0-80212313a8c3\"},{\"id\":\"8b871279-e524-49d5-89a4-80f71a2c54be\"},{\"id\":\"eb1e5616-b6c0-4537-b2b9-dfd395635957\"},{\"id\":\"0eb78377-2091-42a3-93d8-87e06e1b5abd\"},{\"id\":\"b55b2ade-2e8d-407b-afa4-5d0b0b7e759b\"},{\"id\":\"7706071e-55be-467d-b383-4982e686b160\"},{\"id\":\"0607d72c-398c-44ff-ac1e-7a625c65e234\"},{\"id\":\"4cc6d5b4-fe98-4a51-872e-2635c099f869\"},{\"id\":\"ac814fcb-ec4d-4eff-8950-b4597724429f\"},{\"id\":\"b574e156-3e0c-4458-96bb-2a88474d835a\"}],\"cells\":{\"f22ceeae-4f4e-46d6-81ac-aa48799ace38:1c64de23-a2ec-49d6-8657-4d8c5767b093\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"05ec4f5c-78e4-4a55-a258-4a7e7fc116d5:1c64de23-a2ec-49d6-8657-4d8c5767b093\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"99ed8712-420a-4f6e-be50-da9a36b0a3b1:1c64de23-a2ec-49d6-8657-4d8c5767b093\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"356dd6a4-9663-478a-989f-7bb174e6adc4\",\"columns\":[\"8a4e5e67-e0e0-4888-b9ee-7eb082c1d261\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"4e6254ec-05c2-492c-a4af-b8e939138167\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"9343dec4-8f83-4c78-b767-01e4cd4080c3\",\"label\":\"A\",\"width\":145},{\"id\":\"47d16924-460a-4b80-a051-313cd75ee9bb\",\"label\":\"B\",\"width\":145},{\"id\":\"312ba951-2a3c-4be6-b4d5-210c88cddc52\",\"label\":\"C\",\"width\":145},{\"id\":\"4365a9c2-aaae-472d-b4b7-c09b9a623c78\",\"label\":\"D\",\"width\":145},{\"id\":\"f8495609-79e3-4979-a4cd-095835e8de78\",\"label\":\"E\",\"width\":145},{\"id\":\"b3afe3cd-2cf2-4d6c-80bf-5e19f632a73a\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"bea1b7f3-b9c6-4b75-a1bd-b659d3450961\"},{\"id\":\"8cd15d7a-63d0-4aff-a501-ba3fe74981b1\"},{\"id\":\"199ee8eb-9980-4724-a84e-177195b0d03c\"},{\"id\":\"ab985272-62db-4daa-8071-48e54e0c7caf\"},{\"id\":\"4333cb8b-15f0-4292-b26b-984fea43aea4\"},{\"id\":\"6e870b7e-f184-4476-b9ca-b96b3e202de9\"},{\"id\":\"63d972a9-c501-4ea1-a3cb-e27278d5c8b0\"},{\"id\":\"a2f0a573-681c-4dd6-8a5e-d49491d23f21\"},{\"id\":\"13fb9c7a-ac57-4cad-8e1d-a6ad0eea80e3\"},{\"id\":\"c75b5c75-c91a-47d0-9cc0-dd65bc1f7999\"},{\"id\":\"a5a94630-a7e7-409b-a0da-f6f4f7c0de59\"},{\"id\":\"427ef0a5-e2d9-43e8-bd29-604b1ba17f18\"},{\"id\":\"36d527bf-c935-4f81-81c3-15c1659a8215\"},{\"id\":\"32413f68-e1ac-4603-b8d8-63db72a682ee\"},{\"id\":\"5cffdd16-52ae-48c3-b16f-1679b917ac04\"},{\"id\":\"acc78b44-c7c9-4caa-8060-c40f12c43cd2\"},{\"id\":\"03c89c64-c8a4-480e-86c3-cd4306017150\"},{\"id\":\"167af621-8ca8-4d97-b8ee-387ee3a8ce91\"},{\"id\":\"712e13ff-fc71-47a8-90b1-3090bfdc5825\"},{\"id\":\"d3078f3d-d9af-4eab-a2a7-fe4fea0e7183\"}],\"cells\":{\"bea1b7f3-b9c6-4b75-a1bd-b659d3450961:9343dec4-8f83-4c78-b767-01e4cd4080c3\":{\"value\":\"Unit\"},\"bea1b7f3-b9c6-4b75-a1bd-b659d3450961:47d16924-460a-4b80-a051-313cd75ee9bb\":{\"value\":\"Grams\"},\"8cd15d7a-63d0-4aff-a501-ba3fe74981b1:9343dec4-8f83-4c78-b767-01e4cd4080c3\":{\"value\":\"g\"},\"8cd15d7a-63d0-4aff-a501-ba3fe74981b1:47d16924-460a-4b80-a051-313cd75ee9bb\":{\"value\":1},\"199ee8eb-9980-4724-a84e-177195b0d03c:9343dec4-8f83-4c78-b767-01e4cd4080c3\":{\"value\":\"tbsp\"},\"199ee8eb-9980-4724-a84e-177195b0d03c:47d16924-460a-4b80-a051-313cd75ee9bb\":{\"value\":14},\"ab985272-62db-4daa-8071-48e54e0c7caf:9343dec4-8f83-4c78-b767-01e4cd4080c3\":{\"value\":\"cup\"},\"ab985272-62db-4daa-8071-48e54e0c7caf:47d16924-460a-4b80-a051-313cd75ee9bb\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"1da6e9d5-e2f0-4e8b-bc1e-3b6b9e65e53f\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"471938e1-0e19-4896-9cc7-a1765c9ff52d\",\"label\":\"A\",\"width\":145},{\"id\":\"10d6ada8-e31d-4f26-b968-508a618b0af4\",\"label\":\"B\",\"width\":145},{\"id\":\"8fdbc80e-b3a5-489d-857e-3d047a8efa38\",\"label\":\"C\",\"width\":145},{\"id\":\"1a27f7bf-cd21-4a17-91f0-4358e61e5d80\",\"label\":\"D\",\"width\":145},{\"id\":\"d44c1451-fba0-41c0-bf0e-2fabd66c3d46\",\"label\":\"E\",\"width\":145},{\"id\":\"e241b9b5-d985-4e31-84a9-391897ce0265\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"35ee4457-acec-4372-85f7-d68b63e646f6\"},{\"id\":\"bbf9e52d-b74c-4130-a5a6-34df02549245\"},{\"id\":\"b0f1aefd-f7f7-4f1a-8b43-1506291d3b89\"},{\"id\":\"bc7b8fce-7555-4f88-bd84-62d52f9ca623\"},{\"id\":\"805a0ce3-8ed3-4826-8d2d-5b9f47360d9b\"},{\"id\":\"38a26c7d-df70-4f1b-bd9e-4e9cb83f1f1b\"},{\"id\":\"e7d1b88f-e792-484d-b336-f0dac67ee52a\"},{\"id\":\"ccf9d6ed-9275-4199-8c00-306da6d4813e\"},{\"id\":\"d00012bf-7ac3-44eb-858c-d1ddab462bfc\"},{\"id\":\"86e141ad-0f64-4f92-bf70-eac15ffd70ef\"},{\"id\":\"a549670b-a816-4ec7-8351-3fec557d552b\"},{\"id\":\"08fd2856-5b04-4051-94f6-c48393ad9894\"},{\"id\":\"16089997-c282-4608-9f8e-1d696d101cee\"},{\"id\":\"cbd54b76-d91c-44ad-9dfc-4704839caf4b\"},{\"id\":\"992b8d94-2344-4bf3-8bf1-28ce3bc124a2\"},{\"id\":\"3b5af3a9-bd86-4539-9d65-cbf257cf48f3\"},{\"id\":\"027a16e8-18f1-4358-914e-c48cbec5b761\"},{\"id\":\"365fc2b1-dde7-44ca-a7eb-41dc6768be41\"},{\"id\":\"f496f843-4645-48c2-a25c-d657b62a0032\"},{\"id\":\"b3b409af-a7d9-4738-bccd-315ab17738a8\"}],\"cells\":{\"35ee4457-acec-4372-85f7-d68b63e646f6:471938e1-0e19-4896-9cc7-a1765c9ff52d\":{\"value\":\"Group\"},\"35ee4457-acec-4372-85f7-d68b63e646f6:10d6ada8-e31d-4f26-b968-508a618b0af4\":{\"value\":\"Example\"},\"bbf9e52d-b74c-4130-a5a6-34df02549245:471938e1-0e19-4896-9cc7-a1765c9ff52d\":{\"value\":\"Grains\"},\"bbf9e52d-b74c-4130-a5a6-34df02549245:10d6ada8-e31d-4f26-b968-508a618b0af4\":{\"value\":\"Rolled oats\"},\"b0f1aefd-f7f7-4f1a-8b43-1506291d3b89:471938e1-0e19-4896-9cc7-a1765c9ff52d\":{\"value\":\"Protein\"},\"b0f1aefd-f7f7-4f1a-8b43-1506291d3b89:10d6ada8-e31d-4f26-b968-508a618b0af4\":{\"value\":\"Tofu\"},\"bc7b8fce-7555-4f88-bd84-62d52f9ca623:471938e1-0e19-4896-9cc7-a1765c9ff52d\":{\"value\":\"Vegetables\"},\"bc7b8fce-7555-4f88-bd84-62d52f9ca623:10d6ada8-e31d-4f26-b968-508a618b0af4\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"4237aa42-d95c-483e-865f-1e803bab6b98\",\"name\":\"Ingredients\",\"sheet\":\"9c7a858b-a8e7-42d1-ab85-d581af1c718a\",\"header\":\"cbd4310e-b345-44d7-887c-3cafd2c119a6\",\"columns\":[{\"id\":\"42efe54a-24e9-43d3-a03f-8b3ac921f96c\",\"name\":\"Ingredient\",\"column\":\"05284a54-d640-4670-a385-65b0b056e551\"},{\"id\":\"7d44e4bd-fadd-4e8c-bf9a-8cf6c1acb1d5\",\"name\":\"Serving (g)\",\"column\":\"dbf060d9-ca14-41ab-8c82-bea7c23f0a59\"},{\"id\":\"a3385657-1d95-4d2f-a4d0-3abe18a3b002\",\"name\":\"Calories (kcal)\",\"column\":\"313ea9f3-8398-4eb7-acc9-f002f4886adf\"},{\"id\":\"587b8ea6-e76f-4d0a-8cc7-31801ba7822b\",\"name\":\"Protein (g)\",\"column\":\"4d2f567e-2011-4bd6-a7df-f195aff97ace\"},{\"id\":\"112ec4c2-3cd1-4a74-8ea0-7cf5c3b235c2\",\"name\":\"Conversion Unit\",\"column\":\"45de532a-c737-47ae-ba51-661658a7ceb0\"},{\"id\":\"80d300c1-4601-4bb1-8f53-634ff8bb397a\",\"name\":\"Calories per g\",\"column\":\"dd07c285-601e-470e-be7a-65a8afc4c826\"}],\"rows\":[\"7bc2f08c-ab29-4e08-af21-eab8105e9d99\",\"743ab22f-a73b-45f8-a74d-231aff7dc885\",\"1f2d42b1-17aa-4e38-aee9-b3e98873341a\",\"7eb96839-9643-4601-9c97-f6e51737d40f\",\"996b5c07-ba65-4058-a81d-eb9ee4ed7f54\",\"811a272e-fb34-4c8f-b1ac-751204513f8e\",\"70437052-175f-439a-a1e2-a99f667b519c\",\"b63dc146-ae6e-4724-9a69-e395f6631c18\",\"6b736af4-78f6-437e-a56a-5204126bbb25\",\"417cd8ce-5f63-434b-9587-e8d7dca4150d\",\"6ff0ca7d-2ea9-442f-bb62-cad6074d1487\",\"278d2b7d-ac0e-41d9-a419-51ef08004d0d\",\"5e752a25-10ba-451d-81c9-d253a7e46cc5\",\"36be3c33-d971-48d7-8af7-07729bcf6c23\",\"68c3d815-949c-4f56-a9dd-ba4cfce687b0\"]},{\"id\":\"7092a431-afda-40b6-ae8e-a33b0a4ab657\",\"name\":\"Meals\",\"sheet\":\"15b2cd07-231d-4704-9930-b9c042e036ff\",\"header\":\"ca531c39-b612-4e54-8f3c-971b4a8a040f\",\"columns\":[{\"id\":\"b1af627c-fbae-4107-937c-14635013252e\",\"name\":\"Meal\",\"column\":\"7228400f-295a-4d14-bf5b-bd9b8e8d27eb\"},{\"id\":\"a3190182-f4c2-47c0-853a-c8c1dd1d0ce1\",\"name\":\"Ingredient\",\"column\":\"f79ef98b-1812-48f5-82cc-c28641a6c62e\"},{\"id\":\"63e2f80c-4c3d-42ea-851c-8b16448b394f\",\"name\":\"Amount (g)\",\"column\":\"aa95aa72-d4f7-441e-93ff-98ce338ec06f\"},{\"id\":\"8c94fbe5-708c-428e-a842-2657b7091818\",\"name\":\"Calories\",\"column\":\"4d5f9d84-5ae9-4319-8fee-da9d64963ae6\"},{\"id\":\"d0fa105f-fd3e-4e4e-900d-7ad455baa460\",\"name\":\"Notes\",\"column\":\"a9581146-88fd-46a7-9576-10e5ecad94e6\"}],\"rows\":[\"34227615-7684-418a-8cb9-fdcc58c1c7e2\",\"c1f0f0fc-1bcd-4f08-b617-ad933a76a11d\",\"bf8325a2-191f-40ff-9e90-cd0e9a143e67\",\"895fee2a-597e-4366-adfd-abd8f7fef7e5\",\"358085c0-b2fe-4a30-b2fe-f65a7225966a\",\"94f6e86c-f88d-4886-a37c-c9045375f0c9\"]},{\"id\":\"0792fb61-dd99-4456-9670-15643574baa9\",\"name\":\"Master\",\"sheet\":\"1b6b89aa-6ecd-4203-a123-88649236afb3\",\"header\":\"4b2f1b58-e9ec-47d3-b340-fab53f9ce648\",\"columns\":[{\"id\":\"1b0a114b-7ba6-4420-9f79-f751d8f6257e\",\"name\":\"Date\",\"column\":\"c1d8c057-e6f3-4706-a4ef-58e67d3d6577\"},{\"id\":\"9d0b952a-a896-4628-bb19-907cd271df43\",\"name\":\"Food\",\"column\":\"a53d48a1-0e0e-4ea6-b393-ef37a26fc0ea\"},{\"id\":\"31d7e698-e1d8-414c-9576-2aae112596f7\",\"name\":\"Amount (g)\",\"column\":\"12dd63c3-e674-4092-83d9-65b05b752fd2\"},{\"id\":\"eae230cc-fe9c-4ea6-acbe-8d6bdfb1ab49\",\"name\":\"Calories\",\"column\":\"76b1a3e3-fa83-493f-88d9-8c97cc1bcaee\"},{\"id\":\"65d00ffd-deb5-44ae-9cef-56df91135833\",\"name\":\"Protein (g)\",\"column\":\"3bdfdacd-0a43-45b2-96ec-ce7b21fa428f\"},{\"id\":\"f8f18c29-f069-42c4-9b2e-5a604f6e253a\",\"name\":\"Notes\",\"column\":\"80ad83a9-f38f-4985-8692-136618c2d3be\"}],\"rows\":[\"b9e72c9d-eef8-4dd1-8e9c-a7f9641128dc\",\"86b42a47-f127-4f01-a376-ce4bcafe1c25\",\"c86de482-fb6a-4b15-91ee-a04092db8a3a\",\"58724fa8-c675-4d8e-bd7f-2bf70c0eb2b2\"]},{\"id\":\"bd1b7ac3-50d6-447f-8c22-f38b9fb1bdce\",\"name\":\"Units\",\"sheet\":\"4e6254ec-05c2-492c-a4af-b8e939138167\",\"header\":\"bea1b7f3-b9c6-4b75-a1bd-b659d3450961\",\"columns\":[{\"id\":\"3d5462e0-965f-45ce-bac3-c78582617381\",\"name\":\"Unit\",\"column\":\"9343dec4-8f83-4c78-b767-01e4cd4080c3\"},{\"id\":\"fe9475ed-ca3a-4a9e-b439-6add169039e0\",\"name\":\"Grams\",\"column\":\"47d16924-460a-4b80-a051-313cd75ee9bb\"}],\"rows\":[\"8cd15d7a-63d0-4aff-a501-ba3fe74981b1\",\"199ee8eb-9980-4724-a84e-177195b0d03c\",\"ab985272-62db-4daa-8071-48e54e0c7caf\"]},{\"id\":\"b37efd0a-3bf7-4bea-ad88-261d5fad7f4a\",\"name\":\"FoodGroups\",\"sheet\":\"1da6e9d5-e2f0-4e8b-bc1e-3b6b9e65e53f\",\"header\":\"35ee4457-acec-4372-85f7-d68b63e646f6\",\"columns\":[{\"id\":\"f9a25177-502e-49ff-9f04-c737dc27797b\",\"name\":\"Group\",\"column\":\"471938e1-0e19-4896-9cc7-a1765c9ff52d\"},{\"id\":\"7d0cadb1-6b06-47a5-a5ff-f875fb5ad0c3\",\"name\":\"Example\",\"column\":\"10d6ada8-e31d-4f26-b968-508a618b0af4\"}],\"rows\":[\"bbf9e52d-b74c-4130-a5a6-34df02549245\",\"b0f1aefd-f7f7-4f1a-8b43-1506291d3b89\",\"bc7b8fce-7555-4f88-bd84-62d52f9ca623\"]}],\"names\":[],\"pickerSources\":{},\"tableActivity\":{\"4237aa42-d95c-483e-865f-1e803bab6b98\":{\"visits\":1}}}"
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
      - alert [ref=e793]: Synthetic preservation failure
      - paragraph [ref=e794]: No success receipt was recorded. No production data was accessed or changed.
    - button "Return and retry" [ref=e796] [cursor=pointer]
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
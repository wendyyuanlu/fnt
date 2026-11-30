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

Expected: "{\"schema\":1,\"id\":\"7c9169e8-3d9b-415a-89b2-677fe606cfdf\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"51dda619-1803-40aa-ba6f-e6d74016a208\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"93b9a8af-f33d-46d3-bb7b-0f90c357cae8\",\"label\":\"A\",\"width\":145},{\"id\":\"24a4f860-a974-4681-805a-3cfc0a746e0f\",\"label\":\"B\",\"width\":145},{\"id\":\"d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\",\"label\":\"C\",\"width\":145},{\"id\":\"68bb2998-8230-4d4d-a400-7ad7dbd05ab2\",\"label\":\"D\",\"width\":145},{\"id\":\"da65affa-af21-4023-8bb7-2725890d0568\",\"label\":\"E\",\"width\":145},{\"id\":\"00bfdd4d-2664-45b3-a212-197a490ed073\",\"label\":\"F\",\"width\":145},{\"id\":\"b42fe033-7bdb-468b-b144-f8f80ee2d334\",\"label\":\"G\",\"width\":145},{\"id\":\"0283a462-660c-4199-81a3-725b87ceeff3\",\"label\":\"H\",\"width\":145},{\"id\":\"98d0790d-64e3-4805-9c19-9bf0f986139d\",\"label\":\"I\",\"width\":145},{\"id\":\"b80009c0-fdca-44d4-b911-fe9ad9c93ef1\",\"label\":\"J\",\"width\":145},{\"id\":\"1082f377-1108-4771-99c5-31fd9cdfa9ad\",\"label\":\"K\",\"width\":145},{\"id\":\"b924c735-782e-4b6c-a43e-12976fef7364\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"e8140935-305a-4a91-9ebf-22fe2e97f7eb\"},{\"id\":\"65e607e3-5824-43d9-9323-519fb4b3319c\"},{\"id\":\"9c350cca-2292-4e53-91d6-db4f2186461e\"},{\"id\":\"c6d86822-2ee2-40d5-8be0-4f0a4353b806\"},{\"id\":\"10a6072c-e736-4c43-a3b3-3fd78eb20bd1\"},{\"id\":\"386a66c6-7070-4a8e-b03a-54348c6c7750\"},{\"id\":\"dac7b4a5-aac0-4b9c-9372-38b892b050fc\"},{\"id\":\"b23dca10-0695-4375-9d5c-7084ba66c5cb\"},{\"id\":\"d564fe04-96fc-433f-bb2a-795b0a87a497\"},{\"id\":\"aff4a4aa-9b8d-400d-acb3-6e03899503f7\"},{\"id\":\"d062d34e-71ff-4c2b-81e4-ec2fcd0eed27\"},{\"id\":\"a4b45a15-5918-4ab2-a785-d75b01415fef\"},{\"id\":\"62dead3d-98ea-4555-8343-8db99549aeb5\"},{\"id\":\"152fbee7-a166-48a3-8fee-1cc8de705d5b\"},{\"id\":\"019bb165-85aa-4780-baf3-7b3ed3a966f9\"},{\"id\":\"01081ce4-1ffd-424b-8d92-376d81815047\"},{\"id\":\"164f408c-b9f6-4771-a64e-7e3940d6b35a\"},{\"id\":\"46aee61a-0028-4a5f-8952-4655d9866944\"},{\"id\":\"f261e12d-ff79-4d07-8fef-ee2c15e533ee\"},{\"id\":\"0713dc47-b8c9-49ba-8941-9520e2ff3df3\"},{\"id\":\"fa1dbd38-4da7-42f5-b9ef-22b768fbe0e9\"},{\"id\":\"1574d910-e315-41b5-a29e-dc42eab12715\"},{\"id\":\"1456ba6d-13b4-48c9-94a4-e5f72142b224\"},{\"id\":\"9e03ee2b-b83c-4943-b28c-e7b21e8fe864\"},{\"id\":\"b8b1be9e-17f0-4790-87a5-10645fe0ecca\"},{\"id\":\"92502f3e-7a22-4beb-a856-8372d24fe0e8\"},{\"id\":\"39305101-dbf6-4063-bf0a-825aaf692720\"},{\"id\":\"a3948c5a-ffda-4223-aaa5-a85e1bee48f4\"},{\"id\":\"e462aa23-c4e7-428c-bce8-3a70ee9bc68f\"},{\"id\":\"9e785b11-4392-4be9-96fa-e556bc9e1e41\"},{\"id\":\"739ff9cd-247a-47a6-9acb-d8e6ea9fa2cd\"},{\"id\":\"101061d3-1483-48ce-aa5a-6ea8375da360\"},{\"id\":\"ae24ddc6-6a7a-4894-8c07-15cfaf52e1fb\"},{\"id\":\"9fd89f62-09a8-431c-9b04-3273091bd7cc\"},{\"id\":\"694ac91b-e673-4d1f-8858-d4f76149b692\"},{\"id\":\"f02bd3ba-d4ab-4822-977d-03efc38d7f5b\"},{\"id\":\"db2ed662-2c1b-46eb-97a4-7c12ff88a72b\"},{\"id\":\"1b7ada5c-0a5c-419e-8a13-1d00a78e7dcc\"},{\"id\":\"1a00a0dd-ab49-4025-962a-901f06576755\"},{\"id\":\"94fd6393-f564-4c64-831e-d9c22ab1d97f\"},{\"id\":\"d1bd6e71-72db-4cbc-a64a-f1b4f7c35c1b\"},{\"id\":\"117030c1-3e4a-4396-ae20-7a4bdb1d138a\"},{\"id\":\"d04e1c38-8c31-491a-890b-ed967bf0702c\"},{\"id\":\"27925e71-7192-472b-82f5-08c035de70f5\"},{\"id\":\"cd9c0adf-eb58-4c32-a248-5487f069f850\"},{\"id\":\"a0dc3fb8-ba93-49d4-b345-b33480827166\"},{\"id\":\"f68d7a66-ba5d-47e5-8865-c024ad3d4bf1\"},{\"id\":\"2c8db88f-a800-4c77-955f-588ccbdec8cb\"},{\"id\":\"aa483cb5-7ece-446b-855a-93b694798aee\"},{\"id\":\"8b553893-8c55-4519-96a4-8986c68533d8\"},{\"id\":\"d28cf5d7-5d70-4227-b1e3-752088da5eb8\"},{\"id\":\"71cf84f5-90f4-4c44-9bfd-dfd6fb0a010b\"},{\"id\":\"26b2b254-aeaf-43fe-af20-d1796f99cc6d\"},{\"id\":\"cfdf7f34-66de-4e42-b014-e3345f105b28\"},{\"id\":\"473192c7-0d7e-4f68-a638-b6db53b356a7\"},{\"id\":\"0b00fd01-c60b-4310-8822-0aa105c6fbfb\"},{\"id\":\"deb461b6-7d13-47a8-9240-46f06d93ce1e\"},{\"id\":\"6119b6e4-9ef5-42ae-b2c7-687a5bbc9822\"},{\"id\":\"1693bede-83d6-4475-8f3b-e4963e5d7ce3\"},{\"id\":\"fa8e8231-03c6-4848-8201-fec1e1105a8f\"},{\"id\":\"b4a2d06b-f3b2-4b60-91c3-1ea8830bf5e4\"},{\"id\":\"1f1dcfe8-28a8-47fb-9d85-3e244dcb57a0\"},{\"id\":\"9188eb58-3d2c-47a5-9ac1-303a5dda9254\"},{\"id\":\"102c33b1-738d-4b32-9c29-b562128d36f7\"},{\"id\":\"ff38d0a5-72c6-44a6-a766-ea456d9cad71\"},{\"id\":\"6442d464-68c2-4278-a0e0-1b37635f54e6\"},{\"id\":\"026d00e5-c8a3-4793-bdc1-083994397a19\"},{\"id\":\"ae6451f7-e6c5-4719-b910-7411c6996a88\"},{\"id\":\"76183252-2e59-4f97-b974-4d68f8c2a7bf\"},{\"id\":\"0cc91f6d-2336-4d15-9fe5-ba3ed6d158e8\"},{\"id\":\"1b4cf4a2-2a35-4386-bbb4-bfdd7381e23d\"},{\"id\":\"cea9f945-1af5-4ec1-a979-e5a84251c8a3\"},{\"id\":\"518db26f-06ff-4f6e-bcbc-4e370779f8c7\"},{\"id\":\"abf5d4d5-86cb-4ac1-89ff-cdef40ea82a6\"},{\"id\":\"81e23bb0-3514-48d1-af08-82e835197b1b\"},{\"id\":\"d81c3940-aab6-4dad-8b90-f33366cf6e5a\"},{\"id\":\"65132dfc-38a8-4cb9-a8c8-caabfd6367f9\"},{\"id\":\"b2cd26b8-a602-4479-9831-4ba2d2950680\"},{\"id\":\"39eab8c5-5874-46c4-b11f-a893d34dcfe6\"},{\"id\":\"c2938bbe-3a10-4603-9a2a-4058100e9c65\"}],\"cells\":{\"e8140935-305a-4a91-9ebf-22fe2e97f7eb:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Ingredient\"},\"e8140935-305a-4a91-9ebf-22fe2e97f7eb:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":\"Serving (g)\"},\"e8140935-305a-4a91-9ebf-22fe2e97f7eb:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":\"Calories (kcal)\"},\"e8140935-305a-4a91-9ebf-22fe2e97f7eb:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":\"Protein (g)\"},\"e8140935-305a-4a91-9ebf-22fe2e97f7eb:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"Conversion Unit\"},\"e8140935-305a-4a91-9ebf-22fe2e97f7eb:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"value\":\"Calories per g\"},\"65e607e3-5824-43d9-9323-519fb4b3319c:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Rolled oats\"},\"65e607e3-5824-43d9-9323-519fb4b3319c:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":40},\"65e607e3-5824-43d9-9323-519fb4b3319c:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":150},\"65e607e3-5824-43d9-9323-519fb4b3319c:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":5},\"65e607e3-5824-43d9-9323-519fb4b3319c:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"cup\"},\"65e607e3-5824-43d9-9323-519fb4b3319c:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"9c350cca-2292-4e53-91d6-db4f2186461e:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Greek yogurt\"},\"9c350cca-2292-4e53-91d6-db4f2186461e:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":170},\"9c350cca-2292-4e53-91d6-db4f2186461e:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":100},\"9c350cca-2292-4e53-91d6-db4f2186461e:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":17},\"9c350cca-2292-4e53-91d6-db4f2186461e:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"tub\"},\"9c350cca-2292-4e53-91d6-db4f2186461e:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"c6d86822-2ee2-40d5-8be0-4f0a4353b806:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Blueberries\"},\"c6d86822-2ee2-40d5-8be0-4f0a4353b806:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":100},\"c6d86822-2ee2-40d5-8be0-4f0a4353b806:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":57},\"c6d86822-2ee2-40d5-8be0-4f0a4353b806:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":0.7},\"c6d86822-2ee2-40d5-8be0-4f0a4353b806:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"g\"},\"c6d86822-2ee2-40d5-8be0-4f0a4353b806:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"10a6072c-e736-4c43-a3b3-3fd78eb20bd1:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Red lentils\"},\"10a6072c-e736-4c43-a3b3-3fd78eb20bd1:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":100},\"10a6072c-e736-4c43-a3b3-3fd78eb20bd1:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":116},\"10a6072c-e736-4c43-a3b3-3fd78eb20bd1:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":9},\"10a6072c-e736-4c43-a3b3-3fd78eb20bd1:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"g\"},\"10a6072c-e736-4c43-a3b3-3fd78eb20bd1:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"386a66c6-7070-4a8e-b03a-54348c6c7750:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Brown rice\"},\"386a66c6-7070-4a8e-b03a-54348c6c7750:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":100},\"386a66c6-7070-4a8e-b03a-54348c6c7750:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":123},\"386a66c6-7070-4a8e-b03a-54348c6c7750:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":2.7},\"386a66c6-7070-4a8e-b03a-54348c6c7750:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"g\"},\"386a66c6-7070-4a8e-b03a-54348c6c7750:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"dac7b4a5-aac0-4b9c-9372-38b892b050fc:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Chickpeas\"},\"dac7b4a5-aac0-4b9c-9372-38b892b050fc:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":100},\"dac7b4a5-aac0-4b9c-9372-38b892b050fc:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":164},\"dac7b4a5-aac0-4b9c-9372-38b892b050fc:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":8.9},\"dac7b4a5-aac0-4b9c-9372-38b892b050fc:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"g\"},\"dac7b4a5-aac0-4b9c-9372-38b892b050fc:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"b23dca10-0695-4375-9d5c-7084ba66c5cb:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Baby spinach\"},\"b23dca10-0695-4375-9d5c-7084ba66c5cb:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":30},\"b23dca10-0695-4375-9d5c-7084ba66c5cb:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":7},\"b23dca10-0695-4375-9d5c-7084ba66c5cb:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":0.9},\"b23dca10-0695-4375-9d5c-7084ba66c5cb:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"cup\"},\"b23dca10-0695-4375-9d5c-7084ba66c5cb:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"d564fe04-96fc-433f-bb2a-795b0a87a497:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Salmon\"},\"d564fe04-96fc-433f-bb2a-795b0a87a497:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":100},\"d564fe04-96fc-433f-bb2a-795b0a87a497:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":208},\"d564fe04-96fc-433f-bb2a-795b0a87a497:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":20},\"d564fe04-96fc-433f-bb2a-795b0a87a497:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"g\"},\"d564fe04-96fc-433f-bb2a-795b0a87a497:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"aff4a4aa-9b8d-400d-acb3-6e03899503f7:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Avocado\"},\"aff4a4aa-9b8d-400d-acb3-6e03899503f7:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":100},\"aff4a4aa-9b8d-400d-acb3-6e03899503f7:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":160},\"aff4a4aa-9b8d-400d-acb3-6e03899503f7:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":2},\"aff4a4aa-9b8d-400d-acb3-6e03899503f7:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"g\"},\"aff4a4aa-9b8d-400d-acb3-6e03899503f7:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"d062d34e-71ff-4c2b-81e4-ec2fcd0eed27:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Olive oil\"},\"d062d34e-71ff-4c2b-81e4-ec2fcd0eed27:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":14},\"d062d34e-71ff-4c2b-81e4-ec2fcd0eed27:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":119},\"d062d34e-71ff-4c2b-81e4-ec2fcd0eed27:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":0},\"d062d34e-71ff-4c2b-81e4-ec2fcd0eed27:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"tbsp\"},\"d062d34e-71ff-4c2b-81e4-ec2fcd0eed27:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"a4b45a15-5918-4ab2-a785-d75b01415fef:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Egg\"},\"a4b45a15-5918-4ab2-a785-d75b01415fef:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":50},\"a4b45a15-5918-4ab2-a785-d75b01415fef:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":72},\"a4b45a15-5918-4ab2-a785-d75b01415fef:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":6.3},\"a4b45a15-5918-4ab2-a785-d75b01415fef:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"each\"},\"a4b45a15-5918-4ab2-a785-d75b01415fef:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"62dead3d-98ea-4555-8343-8db99549aeb5:93b9a8af-f33d-46d3-bb7b-0f90c357cae8\":{\"value\":\"Tofu\"},\"62dead3d-98ea-4555-8343-8db99549aeb5:24a4f860-a974-4681-805a-3cfc0a746e0f\":{\"value\":100},\"62dead3d-98ea-4555-8343-8db99549aeb5:d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\":{\"value\":144},\"62dead3d-98ea-4555-8343-8db99549aeb5:68bb2998-8230-4d4d-a400-7ad7dbd05ab2\":{\"value\":17},\"62dead3d-98ea-4555-8343-8db99549aeb5:da65affa-af21-4023-8bb7-2725890d0568\":{\"value\":\"g\"},\"62dead3d-98ea-4555-8343-8db99549aeb5:00bfdd4d-2664-45b3-a212-197a490ed073\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"63570fed-20ca-4acd-a4b2-d0d006d563f3\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"columns\":[\"3741102c-76a5-42a8-8502-16f850d8f3d7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"84e6ac6a-9b17-498a-a6ee-b21f108637fe\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"be6c15ae-e17b-4a6f-a6c4-8b3570d381ed\",\"label\":\"A\",\"width\":145},{\"id\":\"752baec6-04a0-4b3b-a1a9-fff18ee3aa37\",\"label\":\"B\",\"width\":145},{\"id\":\"2e2fc5ed-a4c8-4b7d-beb2-4e9d3f36c650\",\"label\":\"C\",\"width\":145},{\"id\":\"da42dbdd-6fcd-4a6a-bfe7-04d8d8726d5b\",\"label\":\"D\",\"width\":145},{\"id\":\"c19fcb54-430f-45b4-81f3-7a1f1e4aa3ce\",\"label\":\"E\",\"width\":145},{\"id\":\"ee785de2-edf9-4e14-ae94-df705295a27e\",\"label\":\"F\",\"width\":145},{\"id\":\"d2bde929-3cd5-4461-ba5f-61c10516f584\",\"label\":\"G\",\"width\":145},{\"id\":\"40476c86-546e-4087-ae29-074cb2ec0560\",\"label\":\"H\",\"width\":145},{\"id\":\"b09ae6a2-7d1d-4376-b526-1a4d20745c11\",\"label\":\"I\",\"width\":145},{\"id\":\"68f176d0-9387-4afe-b909-97fb45325e99\",\"label\":\"J\",\"width\":145},{\"id\":\"5b33c607-cc0a-4ce8-9d06-187fdd621889\",\"label\":\"K\",\"width\":145},{\"id\":\"1ed48d22-e338-40c0-ad21-2b16b547fd78\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"ad72b83a-c6a3-4376-861b-c95c50e6772f\"},{\"id\":\"222d3fef-cd36-4661-bbe0-7cb3ac183f86\"},{\"id\":\"0eb7918f-40e1-4710-8468-a3a4ab676d57\"},{\"id\":\"fe3a6f3d-6800-4dd1-819f-4ac19ffd11bf\"},{\"id\":\"d8377c9c-dc48-4ffd-b1c3-5f3c33e505e5\"},{\"id\":\"60c9b47a-153c-4329-b2f8-d5595bb813c2\"},{\"id\":\"49ebc8f6-13bf-4dcd-a207-09fb39626d44\"},{\"id\":\"cb30f8ce-4713-4b21-ac8b-1dccb106baf5\"},{\"id\":\"d53eea3c-10f5-43fa-b04d-5b849f8245ed\"},{\"id\":\"7edd0149-5e3d-4602-b0d9-7c361a7c4ac7\"},{\"id\":\"3ec1b199-0698-4a46-b7fe-49cde521ae24\"},{\"id\":\"935aa0f9-1db1-4e71-a6af-b8d68d3c2fb8\"},{\"id\":\"efde5698-b0ca-40ab-8981-b0bf010515a0\"},{\"id\":\"2bd36b7c-a5d1-47a5-b510-78d9cab15898\"},{\"id\":\"e03b7d74-5c15-42ba-88fc-b2cd56cd2f87\"},{\"id\":\"b74e2e20-17b4-49a8-9303-556ece76b46f\"},{\"id\":\"72715a85-3307-4e98-8f21-28f4895f4045\"},{\"id\":\"2bf11950-c8f4-4319-991d-9fd91d4788f1\"},{\"id\":\"b66d4fc9-9a5d-4ff4-9f06-4fffdc076d95\"},{\"id\":\"d98eb5dc-a68e-4f7a-8ecc-225303110f1e\"},{\"id\":\"70c2c1f1-7978-4978-956e-a0b6bf71628c\"},{\"id\":\"78fd819f-027a-491b-9223-e51db0e5536f\"},{\"id\":\"0638af07-bbe0-470f-b58c-19f439b80c9b\"},{\"id\":\"79916a00-309b-468e-9da9-6cc84ce2aebc\"},{\"id\":\"b7833c53-7279-4854-928e-601da0151ca7\"},{\"id\":\"a6d160ef-1ff9-4d4f-a9fd-79f1eb6e5866\"},{\"id\":\"7839520d-a330-4e56-a4a6-cef87cbe6dd6\"},{\"id\":\"707a015e-7cfb-4b12-9511-2880b776229f\"},{\"id\":\"514fcbc7-b31d-4aa0-9867-352b8a5d7cb6\"},{\"id\":\"427eed9e-de3e-426f-ba01-1f9873a8e3ae\"},{\"id\":\"20c56087-4b71-4169-89f2-f321888f798d\"},{\"id\":\"7f82c0e1-7c7e-46a5-824d-b1600477c33b\"},{\"id\":\"1abc638c-9c91-4293-a061-11abbf1a2646\"},{\"id\":\"675d48e6-9545-44c8-8959-8b4ef37fe04b\"},{\"id\":\"fecaeee0-8d87-463d-b758-0d9ba2116df8\"},{\"id\":\"18c0e170-a42c-425e-86ec-2ad096ae606e\"},{\"id\":\"7a42f915-f40a-4f3d-8907-413e523ee44b\"},{\"id\":\"e72ed073-308c-47e8-bf77-03f523ce90cd\"},{\"id\":\"f645c2bd-9aeb-4e96-a7d0-5da2aa1825d1\"},{\"id\":\"fe95adba-8ff1-43c0-a244-02365ab63ecb\"},{\"id\":\"f821b27e-9f52-494d-9284-d49eabe59f34\"},{\"id\":\"dc6ace70-0abe-4faa-8b31-881ded9772b5\"},{\"id\":\"7ac852b9-2e3f-4b97-84a4-82e1ee754fb3\"},{\"id\":\"89ac0e11-8eb8-4978-80c4-c9b0b8e58a63\"},{\"id\":\"03fd9b31-685d-44c0-92c6-068079b82bef\"},{\"id\":\"3c8a1219-e051-483b-85e5-3f5824708fc0\"},{\"id\":\"7971ccf8-57bd-4024-a51e-d9539052e1d9\"},{\"id\":\"5df7dad1-2492-42b9-860a-3cb9e44c96ee\"},{\"id\":\"116d321a-61ee-44b8-9039-760701368358\"},{\"id\":\"9bf6e222-733a-4e91-980a-01396b38cf6b\"},{\"id\":\"1707b84c-e171-45a1-9e07-800214b5bb6b\"},{\"id\":\"a33dbc41-5e3c-4025-b635-9c0937e718ab\"},{\"id\":\"73ab3416-66ef-41e7-aaaf-32218c330e77\"},{\"id\":\"503908ee-1433-400e-b07e-1b2e0b78b270\"},{\"id\":\"ed3975ee-ab16-485c-af7c-6f2aa0ec18f4\"},{\"id\":\"46584cbd-88cd-4ac2-9299-8e1c7531b71f\"},{\"id\":\"793ada58-cd43-4115-b09e-3712e2418feb\"},{\"id\":\"a6bdd9b6-b353-4de8-bc72-357a80817a39\"},{\"id\":\"ffe98e10-3e9d-4426-8739-9c482bddee48\"},{\"id\":\"83b71220-cee9-47d9-8403-a92f5f55c7f3\"},{\"id\":\"61647345-98e9-449a-a031-da501802d491\"},{\"id\":\"f0ec6b40-b3c4-4eec-bf7f-046b3b874cf5\"},{\"id\":\"995efd96-06ab-46bb-b49e-0ae8edb2c3fc\"},{\"id\":\"6376c1f0-4813-4f6d-9980-8e63ef163b50\"},{\"id\":\"df77e727-4972-402f-b542-7137cad829a9\"},{\"id\":\"8547afe5-33f5-46d6-89c0-0c63c03e3ea4\"},{\"id\":\"f0398a8d-0f50-4040-b1e9-44a5dfccc610\"},{\"id\":\"27c7052f-d161-459d-97e3-a476beebca9b\"},{\"id\":\"4ba92bf6-bbff-4bfa-b8d0-90bd44a58377\"},{\"id\":\"471cc784-0117-48a0-a3be-a2576b75aa53\"},{\"id\":\"fb2df39c-e6e6-4376-aa49-87c8f036867d\"},{\"id\":\"9f18d7cc-2463-4b6f-89c6-51f437bd7031\"},{\"id\":\"6ccba0a7-68c8-4d31-a2cb-17dc4709046a\"},{\"id\":\"fc790bd6-b7cc-45ee-8a2e-892ba51018e8\"},{\"id\":\"9380038d-6a3f-417d-a911-7dcf14f639fc\"},{\"id\":\"902f77f1-46ff-4497-a7ea-b5787d2185df\"},{\"id\":\"1e32dae6-8c33-4fd9-aa36-84bf601cf34e\"},{\"id\":\"6d1d35bf-7d97-4117-a435-6fbc45bab3a2\"},{\"id\":\"3ddde886-5dce-4362-b53a-74c68112ad54\"},{\"id\":\"037d4232-a207-434c-a9ec-75fe73bda6bf\"},{\"id\":\"d408e6bc-4408-4749-84a7-09a406f067f2\"},{\"id\":\"21e62b2f-b2e0-4e93-ad4b-3b46da21161f\"},{\"id\":\"d1889a7d-34c3-4e8d-becd-3e80131f3044\"},{\"id\":\"b3c9e231-6b47-43dc-88c7-391d47309b60\"},{\"id\":\"df1aec83-9b4a-4ed4-b312-de07458080d4\"},{\"id\":\"e320b67d-e98d-468d-ba88-6771d4618824\"},{\"id\":\"76bb8221-a820-4cf6-9124-55928ad70217\"},{\"id\":\"2dd19722-c885-4ba2-8f11-b9e4327a7a1b\"},{\"id\":\"29cb9e6c-4bd5-494e-a807-f11b170ecb1a\"},{\"id\":\"ee0cf0d3-d2b0-4ea1-a0dd-bbb2086cb7d0\"},{\"id\":\"4d353f53-0f66-4dae-bb6c-0ff222981a85\"},{\"id\":\"811cfd05-f551-43e2-a453-95520054cae0\"},{\"id\":\"565d2bf8-a405-42f4-846b-452a76889589\"},{\"id\":\"959f8791-1e99-485d-9e9d-e6134d06b792\"},{\"id\":\"bbcdc6ee-5e3a-4788-ae19-4821ad2dcc5e\"},{\"id\":\"017bb6fe-aa1a-470f-a65e-68be5468f8e4\"},{\"id\":\"065a8d99-ebf1-4980-8fe1-53072d7a2bb4\"},{\"id\":\"5f1dc23f-2724-4b09-a158-d0c56905761f\"},{\"id\":\"b4510f1f-f325-4b98-9a6f-6fd6779b570b\"},{\"id\":\"6f09f945-86de-4659-8d42-ec9d96a459fa\"}],\"cells\":{\"ad72b83a-c6a3-4376-861b-c95c50e6772f:be6c15ae-e17b-4a6f-a6c4-8b3570d381ed\":{\"value\":\"Meal\"},\"ad72b83a-c6a3-4376-861b-c95c50e6772f:752baec6-04a0-4b3b-a1a9-fff18ee3aa37\":{\"value\":\"Ingredient\"},\"ad72b83a-c6a3-4376-861b-c95c50e6772f:2e2fc5ed-a4c8-4b7d-beb2-4e9d3f36c650\":{\"value\":\"Amount (g)\"},\"ad72b83a-c6a3-4376-861b-c95c50e6772f:da42dbdd-6fcd-4a6a-bfe7-04d8d8726d5b\":{\"value\":\"Calories\"},\"ad72b83a-c6a3-4376-861b-c95c50e6772f:c19fcb54-430f-45b4-81f3-7a1f1e4aa3ce\":{\"value\":\"Notes\"},\"222d3fef-cd36-4661-bbe0-7cb3ac183f86:be6c15ae-e17b-4a6f-a6c4-8b3570d381ed\":{\"value\":\"Blueberry breakfast\"},\"222d3fef-cd36-4661-bbe0-7cb3ac183f86:752baec6-04a0-4b3b-a1a9-fff18ee3aa37\":{\"value\":\"Rolled oats\"},\"222d3fef-cd36-4661-bbe0-7cb3ac183f86:2e2fc5ed-a4c8-4b7d-beb2-4e9d3f36c650\":{\"value\":60},\"222d3fef-cd36-4661-bbe0-7cb3ac183f86:da42dbdd-6fcd-4a6a-bfe7-04d8d8726d5b\":{\"value\":225},\"222d3fef-cd36-4661-bbe0-7cb3ac183f86:c19fcb54-430f-45b4-81f3-7a1f1e4aa3ce\":{\"value\":\"Photo: breakfast-demo.png\"},\"0eb7918f-40e1-4710-8468-a3a4ab676d57:be6c15ae-e17b-4a6f-a6c4-8b3570d381ed\":{\"value\":\"Blueberry breakfast\"},\"0eb7918f-40e1-4710-8468-a3a4ab676d57:752baec6-04a0-4b3b-a1a9-fff18ee3aa37\":{\"value\":\"Greek yogurt\"},\"0eb7918f-40e1-4710-8468-a3a4ab676d57:2e2fc5ed-a4c8-4b7d-beb2-4e9d3f36c650\":{\"value\":170},\"0eb7918f-40e1-4710-8468-a3a4ab676d57:da42dbdd-6fcd-4a6a-bfe7-04d8d8726d5b\":{\"value\":100},\"0eb7918f-40e1-4710-8468-a3a4ab676d57:c19fcb54-430f-45b4-81f3-7a1f1e4aa3ce\":{\"value\":\"High-protein breakfast\"},\"fe3a6f3d-6800-4dd1-819f-4ac19ffd11bf:be6c15ae-e17b-4a6f-a6c4-8b3570d381ed\":{\"value\":\"Blueberry breakfast\"},\"fe3a6f3d-6800-4dd1-819f-4ac19ffd11bf:752baec6-04a0-4b3b-a1a9-fff18ee3aa37\":{\"value\":\"Blueberries\"},\"fe3a6f3d-6800-4dd1-819f-4ac19ffd11bf:2e2fc5ed-a4c8-4b7d-beb2-4e9d3f36c650\":{\"value\":80},\"fe3a6f3d-6800-4dd1-819f-4ac19ffd11bf:da42dbdd-6fcd-4a6a-bfe7-04d8d8726d5b\":{\"value\":46},\"fe3a6f3d-6800-4dd1-819f-4ac19ffd11bf:c19fcb54-430f-45b4-81f3-7a1f1e4aa3ce\":{\"value\":\"Fresh fruit\"},\"d8377c9c-dc48-4ffd-b1c3-5f3c33e505e5:be6c15ae-e17b-4a6f-a6c4-8b3570d381ed\":{\"value\":\"Lentil bowl\"},\"d8377c9c-dc48-4ffd-b1c3-5f3c33e505e5:752baec6-04a0-4b3b-a1a9-fff18ee3aa37\":{\"value\":\"Red lentils\"},\"d8377c9c-dc48-4ffd-b1c3-5f3c33e505e5:2e2fc5ed-a4c8-4b7d-beb2-4e9d3f36c650\":{\"value\":180},\"d8377c9c-dc48-4ffd-b1c3-5f3c33e505e5:da42dbdd-6fcd-4a6a-bfe7-04d8d8726d5b\":{\"value\":209},\"d8377c9c-dc48-4ffd-b1c3-5f3c33e505e5:c19fcb54-430f-45b4-81f3-7a1f1e4aa3ce\":{\"value\":\"Batch cooked\"},\"60c9b47a-153c-4329-b2f8-d5595bb813c2:be6c15ae-e17b-4a6f-a6c4-8b3570d381ed\":{\"value\":\"Lentil bowl\"},\"60c9b47a-153c-4329-b2f8-d5595bb813c2:752baec6-04a0-4b3b-a1a9-fff18ee3aa37\":{\"value\":\"Baby spinach\"},\"60c9b47a-153c-4329-b2f8-d5595bb813c2:2e2fc5ed-a4c8-4b7d-beb2-4e9d3f36c650\":{\"value\":30},\"60c9b47a-153c-4329-b2f8-d5595bb813c2:da42dbdd-6fcd-4a6a-bfe7-04d8d8726d5b\":{\"value\":7},\"60c9b47a-153c-4329-b2f8-d5595bb813c2:c19fcb54-430f-45b4-81f3-7a1f1e4aa3ce\":{\"value\":\"Add after cooking\"},\"49ebc8f6-13bf-4dcd-a207-09fb39626d44:be6c15ae-e17b-4a6f-a6c4-8b3570d381ed\":{\"value\":\"Salmon rice bowl\"},\"49ebc8f6-13bf-4dcd-a207-09fb39626d44:752baec6-04a0-4b3b-a1a9-fff18ee3aa37\":{\"value\":\"Salmon\"},\"49ebc8f6-13bf-4dcd-a207-09fb39626d44:2e2fc5ed-a4c8-4b7d-beb2-4e9d3f36c650\":{\"value\":150},\"49ebc8f6-13bf-4dcd-a207-09fb39626d44:da42dbdd-6fcd-4a6a-bfe7-04d8d8726d5b\":{\"value\":312},\"49ebc8f6-13bf-4dcd-a207-09fb39626d44:c19fcb54-430f-45b4-81f3-7a1f1e4aa3ce\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"d960cf05-78e7-43fe-bb70-df335a0840f4\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"b1f0e826-2521-4989-97e0-0e9fa8b0a197\",\"label\":\"A\",\"width\":145},{\"id\":\"676de138-4a33-46f9-86cc-a95ec6127f00\",\"label\":\"B\",\"width\":145},{\"id\":\"aadcdcbc-6c49-443c-a781-60bbfa4558d8\",\"label\":\"C\",\"width\":145},{\"id\":\"4570ea51-2bf6-40a8-82da-e73ec06905ea\",\"label\":\"D\",\"width\":145},{\"id\":\"e7ac76c7-bc30-4b71-a7eb-a0af6fef83bb\",\"label\":\"E\",\"width\":145},{\"id\":\"790cc8d6-994d-4b8a-a2f7-aed8dcb3bdc5\",\"label\":\"F\",\"width\":145},{\"id\":\"2d779d78-f256-4f77-91ae-0abbdecf771e\",\"label\":\"G\",\"width\":145},{\"id\":\"f8296f6e-fd15-4994-bfc2-fab7b7821c62\",\"label\":\"H\",\"width\":145},{\"id\":\"c43bc71a-7f2d-4c8d-a533-f2abf74d5ab7\",\"label\":\"I\",\"width\":145},{\"id\":\"93239765-31eb-468a-bd78-2a17dd988f0b\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"fc1b5c14-0431-400c-bab8-3d6d0e915183\"},{\"id\":\"bc268a15-92e8-466e-ae94-9ccd94f1f294\"},{\"id\":\"083d34e3-104a-4e7b-b459-6ffe496a6c4e\"},{\"id\":\"843d7415-19f2-4581-8d15-2359efc7180c\"},{\"id\":\"d95644f9-d0dd-4e93-8f39-c47cf4c5c8c7\"},{\"id\":\"841e54ab-e65c-4646-8485-058ae4a5a5ae\"},{\"id\":\"74e058d9-324b-4c9b-ad9a-0300aa287bfd\"},{\"id\":\"ed5cd658-17b3-4d4c-bf6e-09e3ba81a3cb\"},{\"id\":\"72c50064-f461-40f3-80fa-edd500d2d758\"},{\"id\":\"b16a5337-a98d-4717-ad8d-064aee5576d8\"},{\"id\":\"daaa77b7-12aa-4634-8c11-10dd1fa27d36\"},{\"id\":\"d68879cf-9b8e-41dc-b171-9ad83e4aa0e5\"},{\"id\":\"837fdf4f-a4a7-4c4c-918d-36ddbd1dc7df\"},{\"id\":\"b61d9dee-3bcd-4928-abf6-e70377442a6e\"},{\"id\":\"b7b158b6-8e92-410c-8723-13f7929254d6\"},{\"id\":\"a40a26d6-88ce-4f0c-999e-b2376af4ef76\"},{\"id\":\"d5f0def3-4348-48fd-aa5a-f88af94a02d0\"},{\"id\":\"b25a4a56-2373-4bc0-b6f4-9f2d431cf7d0\"},{\"id\":\"730c5aa9-4d95-40be-aca0-af38ae112351\"},{\"id\":\"05981985-c955-4e98-acfc-ae37b98a3aff\"},{\"id\":\"192dd2a2-b88a-4de6-8d0d-2110b3d7386d\"},{\"id\":\"981e0d76-8454-44f1-99f3-8db62b92c21a\"},{\"id\":\"1abadf14-946b-41c2-ab64-85149f971fee\"},{\"id\":\"8fbae4bb-ff49-4a82-b828-8fa4f75a95ad\"},{\"id\":\"2adc82da-db29-4498-b12b-d9fd7669bfb0\"},{\"id\":\"956534a9-dcdf-4726-9ab3-10ec3bc61824\"},{\"id\":\"5707faf9-a96e-420a-a1af-26e498a903b3\"},{\"id\":\"93b6cdeb-a01a-4eda-9d00-c33a54c44526\"},{\"id\":\"a8584299-3bc6-4bec-826d-5dcca15f7587\"},{\"id\":\"8c0523a6-5b15-41d9-95b9-1692f6210864\"},{\"id\":\"3f7f1480-5879-4e7f-aeaf-67349c4b713f\"},{\"id\":\"27958dcc-5bb9-482f-a906-87856d6ed612\"},{\"id\":\"2f2a6528-9c90-48df-8ee0-271505102251\"},{\"id\":\"6bc2111c-5b6a-4504-a722-8a705d10408f\"},{\"id\":\"c9866662-7370-4d9e-9518-726adc0631ed\"},{\"id\":\"08067808-6337-4035-97fa-c50a04495077\"},{\"id\":\"4571204a-4963-4b81-b27b-62ff252eac28\"},{\"id\":\"e2b198db-a19a-40de-b608-d183df57916c\"},{\"id\":\"93c476aa-84e1-4176-94c7-0b5a7322066e\"},{\"id\":\"efdcf6ec-9e93-49b4-8fec-4e371eed5f5d\"},{\"id\":\"47a3489f-1ab1-4107-81ee-2c9f0e564b9c\"},{\"id\":\"e6a8423e-472c-4f7b-867a-3945f2235bf2\"},{\"id\":\"9f620a6a-b1a1-4839-bad1-da5dcfdfc66e\"},{\"id\":\"953640a5-ab2a-4061-ad5f-6f2fc04fdcb6\"},{\"id\":\"0fa41857-74ec-4985-967f-61e0de79ca09\"},{\"id\":\"c11f1588-53fa-407e-8085-a099d8ab4560\"},{\"id\":\"d2b42771-b56a-4a6f-841b-c8da88e3b2b8\"},{\"id\":\"4c8b22bd-4b88-4715-9472-9ec87d150aab\"},{\"id\":\"de4a1d66-e961-4619-97bc-57f5adb95cde\"},{\"id\":\"56f2dd04-b526-4e7d-9520-86dabe5f1a19\"},{\"id\":\"cbf9536d-e970-44af-83d9-f7c314d6a4df\"},{\"id\":\"521a5b50-bad7-44a2-b2b0-474e8b50b956\"},{\"id\":\"7ceac51d-5924-4ef5-9278-a4a74dbfe1c8\"},{\"id\":\"d3320435-ad7c-4140-9e21-917bb792adad\"},{\"id\":\"2ebfae97-150a-4617-b2ba-3d395bcee487\"},{\"id\":\"01a8e6c1-d633-44be-ab1c-3d49834db283\"},{\"id\":\"2a15b7a4-6b62-4af5-ba6d-eed8e6c9caae\"},{\"id\":\"3daca03d-c59c-46db-a228-ec5c6ad90989\"},{\"id\":\"cf5373d1-d19e-4899-bb85-f56bd603055e\"},{\"id\":\"182dfb1a-51c3-4512-b580-f90b624c1372\"},{\"id\":\"db9b27f1-1125-48dc-9b68-bebbdf38c9c4\"},{\"id\":\"7b425057-f875-4fdf-8c16-c51fcd07d25a\"},{\"id\":\"66deb2ae-8111-4fa7-8c34-f01e322c713a\"},{\"id\":\"b19b66af-fe13-4a96-b660-023793a6b5ec\"},{\"id\":\"c7614e2c-ed2b-40a4-8ebf-697e851ce4fb\"},{\"id\":\"108f5852-376d-4844-b145-916ce5e521d7\"},{\"id\":\"107a5b5b-e7f7-4bca-8dd5-a6aa1d1c9517\"},{\"id\":\"95285ff2-65c1-48f0-a338-32504ae36ee1\"},{\"id\":\"86db8680-8875-46f6-a786-f56b8115e587\"},{\"id\":\"b1c661ac-edeb-4f3c-9af3-59611dce38d4\"},{\"id\":\"79506661-b10b-4c84-8195-305d2c3730bb\"},{\"id\":\"dffafa1c-854c-4aaa-b6ea-48912b8cca8a\"},{\"id\":\"bc159f06-eaeb-46e7-aac5-6777677921b2\"},{\"id\":\"36e138ee-c5ed-430b-ac9a-cb6ce88bd828\"},{\"id\":\"822725e4-28d5-4008-a9f6-47c4733cb6ab\"},{\"id\":\"b39dfb11-43e8-4f2f-984a-ac22ec6a205b\"},{\"id\":\"2c144640-0c3e-442a-90a2-214bdb964fd4\"},{\"id\":\"71c02bbd-602f-42c5-8173-cb010e7a14f6\"},{\"id\":\"869397b5-75c3-4f10-9519-710da79f97fd\"},{\"id\":\"6d197584-3db8-48e7-af9e-3b198ac00432\"}],\"cells\":{\"fc1b5c14-0431-400c-bab8-3d6d0e915183:b1f0e826-2521-4989-97e0-0e9fa8b0a197\":{\"value\":\"Date\"},\"fc1b5c14-0431-400c-bab8-3d6d0e915183:676de138-4a33-46f9-86cc-a95ec6127f00\":{\"value\":\"Food\"},\"fc1b5c14-0431-400c-bab8-3d6d0e915183:aadcdcbc-6c49-443c-a781-60bbfa4558d8\":{\"value\":\"Amount (g)\"},\"fc1b5c14-0431-400c-bab8-3d6d0e915183:4570ea51-2bf6-40a8-82da-e73ec06905ea\":{\"value\":\"Calories\"},\"fc1b5c14-0431-400c-bab8-3d6d0e915183:e7ac76c7-bc30-4b71-a7eb-a0af6fef83bb\":{\"value\":\"Protein (g)\"},\"fc1b5c14-0431-400c-bab8-3d6d0e915183:790cc8d6-994d-4b8a-a2f7-aed8dcb3bdc5\":{\"value\":\"Notes\"},\"bc268a15-92e8-466e-ae94-9ccd94f1f294:b1f0e826-2521-4989-97e0-0e9fa8b0a197\":{\"value\":\"2026-11-28\"},\"bc268a15-92e8-466e-ae94-9ccd94f1f294:676de138-4a33-46f9-86cc-a95ec6127f00\":{\"value\":\"Blueberry breakfast\"},\"bc268a15-92e8-466e-ae94-9ccd94f1f294:aadcdcbc-6c49-443c-a781-60bbfa4558d8\":{\"value\":310},\"bc268a15-92e8-466e-ae94-9ccd94f1f294:4570ea51-2bf6-40a8-82da-e73ec06905ea\":{\"value\":371},\"bc268a15-92e8-466e-ae94-9ccd94f1f294:e7ac76c7-bc30-4b71-a7eb-a0af6fef83bb\":{\"value\":23},\"bc268a15-92e8-466e-ae94-9ccd94f1f294:790cc8d6-994d-4b8a-a2f7-aed8dcb3bdc5\":{\"value\":\"Breakfast\"},\"083d34e3-104a-4e7b-b459-6ffe496a6c4e:b1f0e826-2521-4989-97e0-0e9fa8b0a197\":{\"value\":\"2026-11-28\"},\"083d34e3-104a-4e7b-b459-6ffe496a6c4e:676de138-4a33-46f9-86cc-a95ec6127f00\":{\"value\":\"Lentil bowl\"},\"083d34e3-104a-4e7b-b459-6ffe496a6c4e:aadcdcbc-6c49-443c-a781-60bbfa4558d8\":{\"value\":210},\"083d34e3-104a-4e7b-b459-6ffe496a6c4e:4570ea51-2bf6-40a8-82da-e73ec06905ea\":{\"value\":216},\"083d34e3-104a-4e7b-b459-6ffe496a6c4e:e7ac76c7-bc30-4b71-a7eb-a0af6fef83bb\":{\"value\":17},\"083d34e3-104a-4e7b-b459-6ffe496a6c4e:790cc8d6-994d-4b8a-a2f7-aed8dcb3bdc5\":{\"value\":\"Lunch\"},\"843d7415-19f2-4581-8d15-2359efc7180c:b1f0e826-2521-4989-97e0-0e9fa8b0a197\":{\"value\":\"2026-11-27\"},\"843d7415-19f2-4581-8d15-2359efc7180c:676de138-4a33-46f9-86cc-a95ec6127f00\":{\"value\":\"Salmon rice bowl\"},\"843d7415-19f2-4581-8d15-2359efc7180c:aadcdcbc-6c49-443c-a781-60bbfa4558d8\":{\"value\":350},\"843d7415-19f2-4581-8d15-2359efc7180c:4570ea51-2bf6-40a8-82da-e73ec06905ea\":{\"value\":558},\"843d7415-19f2-4581-8d15-2359efc7180c:e7ac76c7-bc30-4b71-a7eb-a0af6fef83bb\":{\"value\":35},\"843d7415-19f2-4581-8d15-2359efc7180c:790cc8d6-994d-4b8a-a2f7-aed8dcb3bdc5\":{\"value\":\"Dinner\"},\"d95644f9-d0dd-4e93-8f39-c47cf4c5c8c7:b1f0e826-2521-4989-97e0-0e9fa8b0a197\":{\"value\":\"2026-11-27\"},\"d95644f9-d0dd-4e93-8f39-c47cf4c5c8c7:676de138-4a33-46f9-86cc-a95ec6127f00\":{\"value\":\"Greek yogurt\"},\"d95644f9-d0dd-4e93-8f39-c47cf4c5c8c7:aadcdcbc-6c49-443c-a781-60bbfa4558d8\":{\"value\":170},\"d95644f9-d0dd-4e93-8f39-c47cf4c5c8c7:4570ea51-2bf6-40a8-82da-e73ec06905ea\":{\"value\":100},\"d95644f9-d0dd-4e93-8f39-c47cf4c5c8c7:e7ac76c7-bc30-4b71-a7eb-a0af6fef83bb\":{\"value\":17},\"d95644f9-d0dd-4e93-8f39-c47cf4c5c8c7:790cc8d6-994d-4b8a-a2f7-aed8dcb3bdc5\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"c95d13f0-b042-4b7a-8ccb-4577017f501f\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"39982078-e8ff-4680-a33f-5b71f7777cdb\",\"label\":\"A\",\"width\":145},{\"id\":\"fe79023c-6bb8-413b-adc1-d0b66bddf670\",\"label\":\"B\",\"width\":145},{\"id\":\"b1402d7f-b6df-41ad-b63e-32a081c53b77\",\"label\":\"C\",\"width\":145},{\"id\":\"04698179-811d-4e53-8c38-a0c428634a2c\",\"label\":\"D\",\"width\":145},{\"id\":\"f8a65ae7-8a7c-41b0-8749-527ddabd3232\",\"label\":\"E\",\"width\":145},{\"id\":\"6c04b20c-b930-469f-b7cb-7361c613f397\",\"label\":\"F\",\"width\":145},{\"id\":\"a8dc9960-d608-4e60-9de8-a7c018292d70\",\"label\":\"G\",\"width\":145},{\"id\":\"e2c9a224-69c1-4163-8655-2e0403582b2a\",\"label\":\"H\",\"width\":145},{\"id\":\"af92ec7d-4036-401c-9bd0-85e61da137f6\",\"label\":\"I\",\"width\":145},{\"id\":\"0c24762b-d659-4434-8be1-f4879a99359b\",\"label\":\"J\",\"width\":145},{\"id\":\"77ada03c-64ca-4813-a9ea-c165b37cc6a5\",\"label\":\"K\",\"width\":145},{\"id\":\"1d973a58-b0c4-44d7-83ce-ae91d5a94ad1\",\"label\":\"L\",\"width\":145},{\"id\":\"0c486697-90d9-46e0-8b92-209f6449d497\",\"label\":\"M\",\"width\":145},{\"id\":\"9f59c578-7cc7-406d-9a48-e259bfae48d7\",\"label\":\"N\",\"width\":145},{\"id\":\"08e90401-36ea-41ac-a332-462514a688aa\",\"label\":\"O\",\"width\":145},{\"id\":\"e71cb55d-b372-40c2-a60a-1b2079967688\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"945a0f46-3ff6-4cae-92dc-fb08a1a17d36\"},{\"id\":\"9c0df73a-d43a-4430-a87c-26ee3e6a9cca\"},{\"id\":\"21e2db45-05af-4f83-8d8f-05acd3c88a83\"},{\"id\":\"3f25fe1c-31d6-478e-b046-4f143149a148\"},{\"id\":\"23e15c8b-88ad-4b8d-83ba-5366e3e9a6a6\"},{\"id\":\"35eead93-69f0-4ed6-b071-88cfb898a169\"},{\"id\":\"d5e8ff88-3f73-4eaf-af34-61b3ab523330\"},{\"id\":\"4a97578e-05a1-4af9-9d46-df41c5b2dd35\"},{\"id\":\"7be49210-3e27-407f-9d84-8c6d343140bc\"},{\"id\":\"f9ddbd26-f04e-4334-947c-f4d56ceea311\"},{\"id\":\"a63f63e8-5f29-4ee4-862a-f8d8024b8417\"},{\"id\":\"7839ee06-4aa9-4470-b205-940cb15e65a9\"},{\"id\":\"76f3deab-3a32-4995-9ec1-5b0750564cc2\"},{\"id\":\"0e835ff3-568b-4416-b330-51f8e42d4d20\"},{\"id\":\"7f459954-f8fe-4d7b-a56b-aa2486a866a3\"},{\"id\":\"44bfaad8-7ec7-4064-9ffb-6a79df45f4f6\"},{\"id\":\"f225c97d-0107-46db-8389-9277090adf42\"},{\"id\":\"2b99520e-c0ba-4075-aca7-c90b7c7d2989\"},{\"id\":\"e594bdae-8571-4655-ba67-550b7df66d1d\"},{\"id\":\"858eb2db-dab6-43dd-bf7b-b3dd51ed7ee5\"},{\"id\":\"29a73f89-05c4-44b2-bd4c-8f7c356705ee\"},{\"id\":\"2a0d21a1-dad4-4045-9cc3-c5f88ba0b07d\"},{\"id\":\"6cd2deb3-0c89-46e7-91ee-998dba1e82a5\"},{\"id\":\"425149e5-83a9-4f4d-a20a-0eefbd7d2c0a\"},{\"id\":\"1f6d0ab4-7e0a-4488-8f42-4b8bbbd82673\"},{\"id\":\"558baff6-c3f4-431f-8cc9-1ca9557342bd\"},{\"id\":\"f2d642c2-1b68-434c-804b-388965b638f9\"},{\"id\":\"79ffbbe5-707b-4c6f-9d63-150b3f98726d\"},{\"id\":\"11a039a8-20b2-4317-8fb4-f644643b138c\"},{\"id\":\"cab3550e-df46-4c2f-9be6-75c8af061c24\"},{\"id\":\"13af255f-dbaf-4a3e-9f2a-d23ce4f8b047\"},{\"id\":\"5b25ccc1-5f86-4bd1-92a2-e0146ba79fd0\"},{\"id\":\"b9ad4824-ff21-4b21-abc8-d91f8341679c\"},{\"id\":\"59b7a080-cc11-4b68-bdd4-7f680f2839ff\"},{\"id\":\"107f16dd-b336-4d9d-a8a1-1a0893b20aab\"},{\"id\":\"494202a7-410b-45b9-8788-ba7f75d0759f\"},{\"id\":\"a991ef03-3f4d-4dbe-a4ae-ebfbf42dafca\"},{\"id\":\"5612780d-5f4d-4184-9e95-178ad0a01157\"},{\"id\":\"9b407cdd-cc3b-443c-bf41-5ee79a5828a0\"},{\"id\":\"56f3d692-3345-4d78-8fa9-2446a780fc5a\"},{\"id\":\"85463bb4-677a-45d6-8ce7-f3c5c46b84e2\"},{\"id\":\"4e29a078-a0aa-4050-aa69-b7a0f7a18af6\"},{\"id\":\"54f211ff-e985-4d27-b85b-125ca87f64bc\"},{\"id\":\"7eaa2314-df9e-437e-93f5-157c9e2d872b\"},{\"id\":\"e2a51756-5a22-4c57-ac08-d5d16986edd5\"},{\"id\":\"5f5c2573-17db-407e-b080-6d788c4c9ab6\"},{\"id\":\"4d790553-89f5-493c-9b29-73b735d83c35\"},{\"id\":\"02030f20-fa67-4568-98f8-cc38d3fa8573\"},{\"id\":\"40cac961-803d-4eb3-8c11-8e4b8a15c613\"},{\"id\":\"0171b048-3328-4881-b88b-f399d37e4409\"},{\"id\":\"2280679b-c6cc-4177-a276-63c8b7f95b7d\"},{\"id\":\"6a909181-58d5-4895-b8a6-23141b110d58\"},{\"id\":\"a6429850-6238-4fec-ae2c-96f4dc56f5c1\"},{\"id\":\"6cfc1e81-5dc8-4ed7-9d66-b1ce601bdf28\"},{\"id\":\"1afa0288-f4fb-42b2-b6fd-cba9df64b5eb\"},{\"id\":\"aea8d9c5-b7d3-4c73-b117-a135b8ea374f\"},{\"id\":\"2aae2fac-f819-4ddc-8a1b-8ab862d3e017\"},{\"id\":\"796fe702-42f0-4734-8491-f95b7ff1cb02\"},{\"id\":\"863ed66d-70be-443e-967e-1b7af0f0d084\"},{\"id\":\"d9268959-fdec-4a0a-88d1-70dd11e81348\"},{\"id\":\"51e3e009-713c-4939-a368-a2f81778d2ca\"},{\"id\":\"7f0a343c-561d-49b5-a67e-227186cbd18d\"},{\"id\":\"d2ea05b7-853d-47dd-9d72-e86ff9a9df07\"},{\"id\":\"c96a08ed-5450-49b5-b770-38f8b766eb26\"},{\"id\":\"7f6764e1-28c7-4277-bc9a-d54682875c08\"},{\"id\":\"86bdb4d4-b46e-46b0-80a4-102d9b76fdf2\"},{\"id\":\"90e67e5d-4d92-4312-a9a7-1b84b6a2d272\"},{\"id\":\"f156d046-77c2-421e-8f97-a087444cade6\"},{\"id\":\"7d2b136b-0cd0-4f1f-ace5-68eb1e0f1d42\"},{\"id\":\"bfa3dc7e-4d43-4f9f-a548-33536ed588b5\"},{\"id\":\"141cb420-3929-4b7d-a8d6-d25039721b7e\"},{\"id\":\"21b70d67-99a7-47b9-a511-5c71923082ea\"},{\"id\":\"04a593c2-f6d0-429d-840c-8c894b1c712a\"},{\"id\":\"9b6b911d-80ff-40c4-95b6-4db8711b21c6\"},{\"id\":\"4bda4f2a-b511-41b3-8089-629aad6e5d6f\"},{\"id\":\"05e0b6aa-fa5f-4f59-a699-41a6d9a2f097\"},{\"id\":\"3eaa8806-86fd-4fd0-8830-3079e5b4854b\"},{\"id\":\"656d2bf8-fc62-4672-9780-c81e36bd3af6\"},{\"id\":\"0c5f14bd-9ece-4d17-b1b5-e07c6f87ba09\"},{\"id\":\"2f4614a2-72b8-4400-82db-14d00016adfa\"},{\"id\":\"51391ff5-490c-425f-81a9-2c2381118f5d\"},{\"id\":\"73413a3a-692e-4ce1-9127-109e3cb3c769\"},{\"id\":\"423810b2-cfaa-4f01-ba31-9535a6d324fd\"},{\"id\":\"419004a1-ab50-4e10-bf71-8906cdf2dfb3\"},{\"id\":\"db5d5a93-377b-4021-b956-2b472d9e00e2\"},{\"id\":\"c4925f1d-8b24-4441-90ec-728314d2531c\"},{\"id\":\"3a5c74ae-e324-4f98-9b0d-2196cb9dcf8b\"},{\"id\":\"9caa295b-8e84-48d6-b07a-01478cf1a756\"},{\"id\":\"a3a78166-19b3-4915-97b6-0e6eab4835c7\"},{\"id\":\"b7e3c9d7-53e8-486c-905e-78744f18103d\"},{\"id\":\"e742a4a7-b6fb-4127-94cc-28462abd9c99\"},{\"id\":\"780a61b1-d0e7-40b0-91d8-049f467cf9c7\"},{\"id\":\"2ffc570f-58c1-456c-89bf-20e5dbae14bc\"},{\"id\":\"a96cc7ff-1424-48dd-a65b-666d60d7b611\"},{\"id\":\"a253e90c-120b-42ae-a872-6aed49e8d290\"},{\"id\":\"4bb83e61-154e-4912-bcde-b0c602790dbd\"},{\"id\":\"dd4cfddd-1fba-4fb4-ab72-243d6d63c057\"},{\"id\":\"b769087c-3a7c-498d-b182-0b1ac8bb1cb0\"},{\"id\":\"2551fa42-6ad4-4afe-a896-6b8bed654c76\"},{\"id\":\"ed8be4af-61cc-4474-bc2b-c7c8390ff702\"}],\"cells\":{\"945a0f46-3ff6-4cae-92dc-fb08a1a17d36:39982078-e8ff-4680-a33f-5b71f7777cdb\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"21e2db45-05af-4f83-8d8f-05acd3c88a83:39982078-e8ff-4680-a33f-5b71f7777cdb\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"23e15c8b-88ad-4b8d-83ba-5366e3e9a6a6:39982078-e8ff-4680-a33f-5b71f7777cdb\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"2254a4f0-fba7-444a-a2cc-d34ee460cbfb\",\"columns\":[\"6cdbee38-1e35-4750-9f7f-059e850edfae\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"f3e15c53-f8bd-4c5b-b31f-0f59d7b87871\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"a11e1d0e-e446-4787-aa9b-f0e1f5cbcc2c\",\"label\":\"A\",\"width\":145},{\"id\":\"a86e0ebd-f387-48ba-9a6b-458dfbd9ad83\",\"label\":\"B\",\"width\":145},{\"id\":\"f3a14321-f7c2-4423-b9d2-a80ed995f352\",\"label\":\"C\",\"width\":145},{\"id\":\"6a5b0020-6606-4bc5-872a-f417498e2f61\",\"label\":\"D\",\"width\":145},{\"id\":\"cc972dd4-94d5-47f5-ada1-b56d07e6bb0a\",\"label\":\"E\",\"width\":145},{\"id\":\"56813881-e014-4830-a69f-81f9911cdcf5\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"b8036046-d3f3-405e-b2f3-a134f85f7027\"},{\"id\":\"47e398fd-72e5-4010-bfa9-d3bdf36d1949\"},{\"id\":\"6949ffe5-6020-4d22-8baf-5b0b0d280471\"},{\"id\":\"0bc18623-eed1-487e-b05d-4afda228d915\"},{\"id\":\"fd5a2e5c-ef07-4ac0-821b-4ccc68606c60\"},{\"id\":\"016f4dea-e085-4a3b-8537-33c2757fe622\"},{\"id\":\"273ffc1f-573c-4644-b57b-8f42c22cbd33\"},{\"id\":\"9b5ef48a-296b-4330-84c7-4ec36c45ac90\"},{\"id\":\"69743f1c-0d25-4059-87dd-74a392c3a3b2\"},{\"id\":\"b86f26fe-4ac9-494f-83d7-7f4e9e4202c3\"},{\"id\":\"da82d61a-60a9-45f6-9967-6e1340101867\"},{\"id\":\"7ddd5884-01ca-49b0-abe3-b2699adaa7a8\"},{\"id\":\"e8bc98a3-723f-40e3-a59e-78bc942244ca\"},{\"id\":\"54a01a23-5c76-4150-b8dd-2da3db53c932\"},{\"id\":\"8d083332-5fa3-4f06-a31f-f8cea1e8206b\"},{\"id\":\"5dc8eb3b-bc13-4743-b3d3-f62c5b2809a2\"},{\"id\":\"24eba106-a3d3-43e9-92f9-2703b4327890\"},{\"id\":\"25f6aee4-081c-4451-9f81-ae7f0baf2de2\"},{\"id\":\"51c72f78-82b9-40c1-9e52-31c40131c8fb\"},{\"id\":\"6aca64ff-c501-4b70-8d74-683a14f61d45\"}],\"cells\":{\"b8036046-d3f3-405e-b2f3-a134f85f7027:a11e1d0e-e446-4787-aa9b-f0e1f5cbcc2c\":{\"value\":\"Unit\"},\"b8036046-d3f3-405e-b2f3-a134f85f7027:a86e0ebd-f387-48ba-9a6b-458dfbd9ad83\":{\"value\":\"Grams\"},\"47e398fd-72e5-4010-bfa9-d3bdf36d1949:a11e1d0e-e446-4787-aa9b-f0e1f5cbcc2c\":{\"value\":\"g\"},\"47e398fd-72e5-4010-bfa9-d3bdf36d1949:a86e0ebd-f387-48ba-9a6b-458dfbd9ad83\":{\"value\":1},\"6949ffe5-6020-4d22-8baf-5b0b0d280471:a11e1d0e-e446-4787-aa9b-f0e1f5cbcc2c\":{\"value\":\"tbsp\"},\"6949ffe5-6020-4d22-8baf-5b0b0d280471:a86e0ebd-f387-48ba-9a6b-458dfbd9ad83\":{\"value\":14},\"0bc18623-eed1-487e-b05d-4afda228d915:a11e1d0e-e446-4787-aa9b-f0e1f5cbcc2c\":{\"value\":\"cup\"},\"0bc18623-eed1-487e-b05d-4afda228d915:a86e0ebd-f387-48ba-9a6b-458dfbd9ad83\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"65fb14f5-7756-4302-997c-1a956df4fa19\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"c31d1b77-29ff-476b-9132-0e792dcffc36\",\"label\":\"A\",\"width\":145},{\"id\":\"ab64e2f2-8a2b-44b7-88d1-6cacc970839a\",\"label\":\"B\",\"width\":145},{\"id\":\"ad882411-a330-4fe8-9889-20c738c790b3\",\"label\":\"C\",\"width\":145},{\"id\":\"c90beeb2-c75c-4cbc-888b-58b6825039f6\",\"label\":\"D\",\"width\":145},{\"id\":\"8960466a-3a08-43b7-a0d7-a186660db40e\",\"label\":\"E\",\"width\":145},{\"id\":\"40e014ea-b740-4fbd-8df6-909947797508\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"b8f5e900-3fdd-4589-b5f9-572737bc03db\"},{\"id\":\"fe7b2a40-0b84-4032-ad56-d6c80a50104e\"},{\"id\":\"80c4e659-d88f-4818-b4c0-60bd9ca256b6\"},{\"id\":\"8386cf50-08ee-4a79-81f2-221b132632ad\"},{\"id\":\"d02b5299-b66a-4494-8d47-413fbdfeede2\"},{\"id\":\"c16db609-1cd5-4c2e-aab3-13c6b5c3e1e5\"},{\"id\":\"04e6e171-e32a-48a5-9d3f-509fa3ea3049\"},{\"id\":\"3bf67e19-365f-413a-a859-d5e6f6ad1770\"},{\"id\":\"1aa59a7c-f697-46f3-ac6b-f01916769c1c\"},{\"id\":\"3c272531-ef27-4e17-8c28-7b0dba5b954e\"},{\"id\":\"ed1d9301-ba92-482f-83a6-65088cbe80f0\"},{\"id\":\"b3c77f8d-1f77-4118-9902-68b234ff6f30\"},{\"id\":\"b41615b4-76a3-49d6-9a0d-e141d752f589\"},{\"id\":\"f4498294-5442-4137-84e0-0c31a738af90\"},{\"id\":\"2e9c2609-77b6-4a4e-b238-bd3df22f84b5\"},{\"id\":\"3463e157-06fd-4052-a614-cb7d56d8643d\"},{\"id\":\"bbb9e05d-3f17-4457-9620-49784846dbaa\"},{\"id\":\"daefdd04-a7f5-4cb6-b0d0-5ed417f40776\"},{\"id\":\"78c9b807-6df6-4987-b439-303f638f9cbd\"},{\"id\":\"6cca4511-a07f-4a70-8d62-eb72b72427a8\"}],\"cells\":{\"b8f5e900-3fdd-4589-b5f9-572737bc03db:c31d1b77-29ff-476b-9132-0e792dcffc36\":{\"value\":\"Group\"},\"b8f5e900-3fdd-4589-b5f9-572737bc03db:ab64e2f2-8a2b-44b7-88d1-6cacc970839a\":{\"value\":\"Example\"},\"fe7b2a40-0b84-4032-ad56-d6c80a50104e:c31d1b77-29ff-476b-9132-0e792dcffc36\":{\"value\":\"Grains\"},\"fe7b2a40-0b84-4032-ad56-d6c80a50104e:ab64e2f2-8a2b-44b7-88d1-6cacc970839a\":{\"value\":\"Rolled oats\"},\"80c4e659-d88f-4818-b4c0-60bd9ca256b6:c31d1b77-29ff-476b-9132-0e792dcffc36\":{\"value\":\"Protein\"},\"80c4e659-d88f-4818-b4c0-60bd9ca256b6:ab64e2f2-8a2b-44b7-88d1-6cacc970839a\":{\"value\":\"Tofu\"},\"8386cf50-08ee-4a79-81f2-221b132632ad:c31d1b77-29ff-476b-9132-0e792dcffc36\":{\"value\":\"Vegetables\"},\"8386cf50-08ee-4a79-81f2-221b132632ad:ab64e2f2-8a2b-44b7-88d1-6cacc970839a\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"0d65fd1a-7d83-496c-a947-f886d60bb368\",\"name\":\"Ingredients\",\"sheet\":\"51dda619-1803-40aa-ba6f-e6d74016a208\",\"header\":\"e8140935-305a-4a91-9ebf-22fe2e97f7eb\",\"columns\":[{\"id\":\"b687275c-9807-464f-bb79-a982ac814d39\",\"name\":\"Ingredient\",\"column\":\"93b9a8af-f33d-46d3-bb7b-0f90c357cae8\"},{\"id\":\"3741102c-76a5-42a8-8502-16f850d8f3d7\",\"name\":\"Serving (g)\",\"column\":\"24a4f860-a974-4681-805a-3cfc0a746e0f\"},{\"id\":\"63570fed-20ca-4acd-a4b2-d0d006d563f3\",\"name\":\"Calories (kcal)\",\"column\":\"d2712d4c-77e6-4bad-ac0d-2b26aa1981d6\"},{\"id\":\"0f8d95b1-d25a-4a49-873b-4ecfe96e4fff\",\"name\":\"Protein (g)\",\"column\":\"68bb2998-8230-4d4d-a400-7ad7dbd05ab2\"},{\"id\":\"c6e0f94d-4415-4d63-8694-257ff6192907\",\"name\":\"Conversion Unit\",\"column\":\"da65affa-af21-4023-8bb7-2725890d0568\"},{\"id\":\"2da279e9-c725-4379-a600-40c77b7afbfd\",\"name\":\"Calories per g\",\"column\":\"00bfdd4d-2664-45b3-a212-197a490ed073\"}],\"rows\":[\"65e607e3-5824-43d9-9323-519fb4b3319c\",\"9c350cca-2292-4e53-91d6-db4f2186461e\",\"c6d86822-2ee2-40d5-8be0-4f0a4353b806\",\"10a6072c-e736-4c43-a3b3-3fd78eb20bd1\",\"386a66c6-7070-4a8e-b03a-54348c6c7750\",\"dac7b4a5-aac0-4b9c-9372-38b892b050fc\",\"b23dca10-0695-4375-9d5c-7084ba66c5cb\",\"d564fe04-96fc-433f-bb2a-795b0a87a497\",\"aff4a4aa-9b8d-400d-acb3-6e03899503f7\",\"d062d34e-71ff-4c2b-81e4-ec2fcd0eed27\",\"a4b45a15-5918-4ab2-a785-d75b01415fef\",\"62dead3d-98ea-4555-8343-8db99549aeb5\"]},{\"id\":\"4729dc0a-6486-4865-ac2d-62af5bfeec0b\",\"name\":\"Meals\",\"sheet\":\"84e6ac6a-9b17-498a-a6ee-b21f108637fe\",\"header\":\"ad72b83a-c6a3-4376-861b-c95c50e6772f\",\"columns\":[{\"id\":\"b310caa6-102a-49aa-8e3e-e9e782eacd50\",\"name\":\"Meal\",\"column\":\"be6c15ae-e17b-4a6f-a6c4-8b3570d381ed\"},{\"id\":\"77da7191-d0c1-4071-a284-ff4154bf57f6\",\"name\":\"Ingredient\",\"column\":\"752baec6-04a0-4b3b-a1a9-fff18ee3aa37\"},{\"id\":\"0591f2ab-a50c-46e5-8765-9b17da57df41\",\"name\":\"Amount (g)\",\"column\":\"2e2fc5ed-a4c8-4b7d-beb2-4e9d3f36c650\"},{\"id\":\"19f80bd5-14b8-4485-9d02-c419f6a30f31\",\"name\":\"Calories\",\"column\":\"da42dbdd-6fcd-4a6a-bfe7-04d8d8726d5b\"},{\"id\":\"ef83ecfe-6269-4f09-b127-f34365f214df\",\"name\":\"Notes\",\"column\":\"c19fcb54-430f-45b4-81f3-7a1f1e4aa3ce\"}],\"rows\":[\"222d3fef-cd36-4661-bbe0-7cb3ac183f86\",\"0eb7918f-40e1-4710-8468-a3a4ab676d57\",\"fe3a6f3d-6800-4dd1-819f-4ac19ffd11bf\",\"d8377c9c-dc48-4ffd-b1c3-5f3c33e505e5\",\"60c9b47a-153c-4329-b2f8-d5595bb813c2\",\"49ebc8f6-13bf-4dcd-a207-09fb39626d44\"]},{\"id\":\"01f32ac5-b766-4793-9f3a-1e6746aefbc4\",\"name\":\"Master\",\"sheet\":\"d960cf05-78e7-43fe-bb70-df335a0840f4\",\"header\":\"fc1b5c14-0431-400c-bab8-3d6d0e915183\",\"columns\":[{\"id\":\"779bb7b4-9051-4665-83a2-fd88edde5ebb\",\"name\":\"Date\",\"column\":\"b1f0e826-2521-4989-97e0-0e9fa8b0a197\"},{\"id\":\"42869d87-675f-485e-b97e-aee273a3e403\",\"name\":\"Food\",\"column\":\"676de138-4a33-46f9-86cc-a95ec6127f00\"},{\"id\":\"07401e2f-a293-4838-a3d7-627de5692423\",\"name\":\"Amount (g)\",\"column\":\"aadcdcbc-6c49-443c-a781-60bbfa4558d8\"},{\"id\":\"5e81ecfb-224f-44a5-99b1-f35f5d52d849\",\"name\":\"Calories\",\"column\":\"4570ea51-2bf6-40a8-82da-e73ec06905ea\"},{\"id\":\"1bbc37b5-d1d0-4e04-96d5-638e31aec9a2\",\"name\":\"Protein (g)\",\"column\":\"e7ac76c7-bc30-4b71-a7eb-a0af6fef83bb\"},{\"id\":\"429bd0df-8cd6-4da7-af36-12b44785668b\",\"name\":\"Notes\",\"column\":\"790cc8d6-994d-4b8a-a2f7-aed8dcb3bdc5\"}],\"rows\":[\"bc268a15-92e8-466e-ae94-9ccd94f1f294\",\"083d34e3-104a-4e7b-b459-6ffe496a6c4e\",\"843d7415-19f2-4581-8d15-2359efc7180c\",\"d95644f9-d0dd-4e93-8f39-c47cf4c5c8c7\"]},{\"id\":\"2670da39-89e2-4d45-bebd-f20cd2bfbb76\",\"name\":\"Units\",\"sheet\":\"f3e15c53-f8bd-4c5b-b31f-0f59d7b87871\",\"header\":\"b8036046-d3f3-405e-b2f3-a134f85f7027\",\"columns\":[{\"id\":\"7efae8e3-ca06-4b47-aa7f-1f9a692a6700\",\"name\":\"Unit\",\"column\":\"a11e1d0e-e446-4787-aa9b-f0e1f5cbcc2c\"},{\"id\":\"ea23845b-8733-4e8d-b432-79873bf6ae92\",\"name\":\"Grams\",\"column\":\"a86e0ebd-f387-48ba-9a6b-458dfbd9ad83\"}],\"rows\":[\"47e398fd-72e5-4010-bfa9-d3bdf36d1949\",\"6949ffe5-6020-4d22-8baf-5b0b0d280471\",\"0bc18623-eed1-487e-b05d-4afda228d915\"]},{\"id\":\"6ae6573a-efe7-4364-af22-3f77d50bf07b\",\"name\":\"FoodGroups\",\"sheet\":\"65fb14f5-7756-4302-997c-1a956df4fa19\",\"header\":\"b8f5e900-3fdd-4589-b5f9-572737bc03db\",\"columns\":[{\"id\":\"2ff05613-746f-4266-b6ec-d45b85b1369d\",\"name\":\"Group\",\"column\":\"c31d1b77-29ff-476b-9132-0e792dcffc36\"},{\"id\":\"aa6b323a-2347-4f4a-837e-563e4c9363f7\",\"name\":\"Example\",\"column\":\"ab64e2f2-8a2b-44b7-88d1-6cacc970839a\"}],\"rows\":[\"fe7b2a40-0b84-4032-ad56-d6c80a50104e\",\"80c4e659-d88f-4818-b4c0-60bd9ca256b6\",\"8386cf50-08ee-4a79-81f2-221b132632ad\"]}],\"names\":[],\"pickerSources\":{}}"
Received: "{\"schema\":1,\"id\":\"5aa9539e-52af-4589-b722-067f7d176e14\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"1e02dc22-63d7-411f-ab71-cdd6aaecbf5d\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"309e6842-301d-496a-9d44-6c8e694ce432\",\"label\":\"A\",\"width\":145},{\"id\":\"ec35efb5-7156-4a0b-8a34-963903250f18\",\"label\":\"B\",\"width\":145},{\"id\":\"8bcf467a-fc2d-44da-823a-a105052895a3\",\"label\":\"C\",\"width\":145},{\"id\":\"418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\",\"label\":\"D\",\"width\":145},{\"id\":\"91041a4d-a790-46e1-9ae8-c2a17ed9b289\",\"label\":\"E\",\"width\":145},{\"id\":\"e375dd80-c200-41c2-a805-86e42322746a\",\"label\":\"F\",\"width\":145},{\"id\":\"97745c6d-77fd-44f0-8542-01c5eed8c450\",\"label\":\"G\",\"width\":145},{\"id\":\"860837b8-793f-4b8e-97dc-c9f0fc284056\",\"label\":\"H\",\"width\":145},{\"id\":\"d4c61f2c-e8b6-4acd-ad52-a6e06b374bb8\",\"label\":\"I\",\"width\":145},{\"id\":\"b5a0b8a8-9d81-4ce5-bbe7-bb9a549525cf\",\"label\":\"J\",\"width\":145},{\"id\":\"7bff91ae-c40d-48dd-8dfd-48e309440144\",\"label\":\"K\",\"width\":145},{\"id\":\"934db11f-0c9f-43f6-a25f-481fab5950e3\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"915a2aef-5e70-40d2-b47a-eff5bec97a85\"},{\"id\":\"49a63f1c-058d-49b6-b456-17da0c076be4\"},{\"id\":\"73c3dfa2-87c9-481f-8943-4a3f4ce49f0c\"},{\"id\":\"77807ea5-0b61-472a-b699-1e73dddf4d8e\"},{\"id\":\"ae2721ed-56a6-431c-acf9-809b3f40d7d7\"},{\"id\":\"cc9a6304-9754-41bb-a730-8af879c14f1c\"},{\"id\":\"a029bdc9-a402-44a6-ae5a-3e50ecaf3494\"},{\"id\":\"a08abf59-b834-45ce-a7f8-e0a18673d0fb\"},{\"id\":\"bed44881-d83c-40f7-abc5-178ee59f6605\"},{\"id\":\"f9a9f0b0-597e-47e8-bfd1-0cde7a9c2b18\"},{\"id\":\"63ce6dde-82a4-45fc-8198-3343117d2f34\"},{\"id\":\"e0173794-69e8-4876-8d3d-2e79d4883bc9\"},{\"id\":\"24e70e59-75e6-4ed4-a0e9-a577798ac9f5\"},{\"id\":\"781dc8a9-941a-465e-b6bf-19efff9a82e0\"},{\"id\":\"c4d44076-bc7d-4b1a-a3e1-338bb1dee739\"},{\"id\":\"62607af9-69b7-404e-a56c-276649539797\"},{\"id\":\"c9d17eee-7306-4f8e-bd96-a58990718d32\"},{\"id\":\"56dee3d2-dd5e-4c4c-bff0-ed703dc321a0\"},{\"id\":\"06e6dda1-9b43-40e5-87bd-1881ea513284\"},{\"id\":\"28085974-f43e-49c3-9bcc-1497d7d2eba7\"},{\"id\":\"f9de6f18-3ded-40a1-85d8-e850efab1889\"},{\"id\":\"b3c0afa3-b995-4b3c-82de-9f6d838ceece\"},{\"id\":\"a74b4dfc-95e6-4285-9531-800e6594d826\"},{\"id\":\"fb32e51e-0543-4ffe-b917-3bef2935b48e\"},{\"id\":\"c4bf0520-994f-4228-91a3-04a8979bff2a\"},{\"id\":\"5e5867e8-0fe2-4336-84a3-9c4aa43b6825\"},{\"id\":\"0fca3e20-5e9d-4c52-9301-e9f1cf211501\"},{\"id\":\"c1ccb7b2-3510-4d64-96cc-f14a57015945\"},{\"id\":\"83e00303-a027-410b-806c-e0b33e2b2e1f\"},{\"id\":\"4f4d1727-2a54-46ea-a545-4053ce5a15bc\"},{\"id\":\"40aebf94-c939-4ec2-bab7-012731c61bbd\"},{\"id\":\"5c2eae36-b970-4710-90bf-da01c8b121d1\"},{\"id\":\"01475c94-45d1-4497-98ce-bc2b416ca292\"},{\"id\":\"c0c1087d-c89e-4b9f-93ff-dacc92372892\"},{\"id\":\"36daf1a4-5e0c-479e-8569-c97a8973c2db\"},{\"id\":\"c2d7b4b1-f10f-435c-bfdc-9a369f69b696\"},{\"id\":\"0dad8992-cc60-491e-9f7f-2bc13ffcde1b\"},{\"id\":\"5bc50fa7-25b4-4377-9ae9-4f7e10dea063\"},{\"id\":\"5dc0a702-3787-47f3-9b74-38d25d2a2abd\"},{\"id\":\"cb19e53a-d30d-431b-881c-f268dae4e573\"},{\"id\":\"47ae912d-b8f4-47a9-8ea6-87f867ee0712\"},{\"id\":\"43a7ab53-3862-4e55-b3ff-573d1bbc0ea2\"},{\"id\":\"085cbd30-74fa-44c2-9851-ed64b4ac9831\"},{\"id\":\"18a108d9-dca1-4e0d-9666-e16f1d711ce0\"},{\"id\":\"6198a5d5-40d1-4c3d-b464-95c8228b6776\"},{\"id\":\"1f853e46-d6c0-4c5b-83c4-31b7edf561cb\"},{\"id\":\"d4c516ed-6602-4f18-a59b-bcbc01a921b4\"},{\"id\":\"380c5464-ebb6-45a8-8ba9-8e1fe755dfb9\"},{\"id\":\"40034f02-f63e-454a-bdae-664881dd1c68\"},{\"id\":\"94aaf33a-4c66-47bd-8baf-8d960d7de32f\"},{\"id\":\"881a83e5-07f8-47fa-a04c-86b985e46b26\"},{\"id\":\"90505d12-532b-4729-84fb-88144035bed4\"},{\"id\":\"0eab7510-aba5-4693-9ec8-b39df1d5df43\"},{\"id\":\"4fc3b28b-fad5-4f12-8731-77b76233f2f1\"},{\"id\":\"fb928572-adb7-4266-a913-83b71a83ea30\"},{\"id\":\"32d69f01-3df3-45fb-9c40-96bd1cef70ae\"},{\"id\":\"c0157b3b-41d8-4f21-b20b-54df481fd09f\"},{\"id\":\"68fa2498-7e72-44df-aced-4bd481184da8\"},{\"id\":\"0e1f63dc-05c1-4974-823f-2c3af5aa29e4\"},{\"id\":\"77f213b5-f452-44c3-baf4-0138b997e5bd\"},{\"id\":\"7710ecfe-3769-4e64-8567-784f34b7e6cb\"},{\"id\":\"4dba1e20-7fc4-4161-8db8-ab2fb438fa31\"},{\"id\":\"54673f80-b2eb-452d-8320-6d5c0111fab7\"},{\"id\":\"b037e677-56f5-4068-a795-4464b8257db3\"},{\"id\":\"93a521f9-13c2-4e55-bbc7-a2c471f4a9f9\"},{\"id\":\"6584e74f-81f2-4af2-89c9-21bfd3b1ce7e\"},{\"id\":\"a067d11f-9676-40d6-bc03-9f7aa361ccf0\"},{\"id\":\"0ab10633-cec3-4fd6-87f3-85e171d83869\"},{\"id\":\"769ce9ef-3000-4f0b-a413-00cb49d3c1ab\"},{\"id\":\"a224e51b-4e34-49b2-b043-451caba56b57\"},{\"id\":\"1abc9971-b083-4056-ae2e-b2290e176adf\"},{\"id\":\"98718011-f5b1-499b-94ec-abb2a2afd147\"},{\"id\":\"e20b86f7-a3be-4dc3-9d71-516591676c09\"},{\"id\":\"a7bc7ebb-a857-47fa-b616-41adf20d8575\"},{\"id\":\"9fb73784-4d89-476f-a723-5b794b100856\"},{\"id\":\"08ce551f-9aee-455a-93fd-8a51dc609f0e\"},{\"id\":\"dadddb44-da4c-4310-abc5-af09fc5b1c9e\"},{\"id\":\"2856ac2c-9aeb-41e0-9b72-c7a3b02ca6cc\"},{\"id\":\"53894ea2-c9c8-4637-9c75-99ca6996c7c2\"},{\"id\":\"0a2b8062-7a1d-4e1b-93ac-06140aa472dd\"}],\"cells\":{\"915a2aef-5e70-40d2-b47a-eff5bec97a85:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Ingredient\"},\"915a2aef-5e70-40d2-b47a-eff5bec97a85:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":\"Serving (g)\"},\"915a2aef-5e70-40d2-b47a-eff5bec97a85:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":\"Calories (kcal)\"},\"915a2aef-5e70-40d2-b47a-eff5bec97a85:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":\"Protein (g)\"},\"915a2aef-5e70-40d2-b47a-eff5bec97a85:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"Conversion Unit\"},\"915a2aef-5e70-40d2-b47a-eff5bec97a85:e375dd80-c200-41c2-a805-86e42322746a\":{\"value\":\"Calories per g\"},\"49a63f1c-058d-49b6-b456-17da0c076be4:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Rolled oats\"},\"49a63f1c-058d-49b6-b456-17da0c076be4:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":40},\"49a63f1c-058d-49b6-b456-17da0c076be4:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":150},\"49a63f1c-058d-49b6-b456-17da0c076be4:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":5},\"49a63f1c-058d-49b6-b456-17da0c076be4:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"cup\"},\"49a63f1c-058d-49b6-b456-17da0c076be4:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"73c3dfa2-87c9-481f-8943-4a3f4ce49f0c:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Greek yogurt\"},\"73c3dfa2-87c9-481f-8943-4a3f4ce49f0c:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":170},\"73c3dfa2-87c9-481f-8943-4a3f4ce49f0c:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":100},\"73c3dfa2-87c9-481f-8943-4a3f4ce49f0c:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":17},\"73c3dfa2-87c9-481f-8943-4a3f4ce49f0c:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"tub\"},\"73c3dfa2-87c9-481f-8943-4a3f4ce49f0c:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"77807ea5-0b61-472a-b699-1e73dddf4d8e:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Blueberries\"},\"77807ea5-0b61-472a-b699-1e73dddf4d8e:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":100},\"77807ea5-0b61-472a-b699-1e73dddf4d8e:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":57},\"77807ea5-0b61-472a-b699-1e73dddf4d8e:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":0.7},\"77807ea5-0b61-472a-b699-1e73dddf4d8e:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"g\"},\"77807ea5-0b61-472a-b699-1e73dddf4d8e:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"ae2721ed-56a6-431c-acf9-809b3f40d7d7:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Red lentils\"},\"ae2721ed-56a6-431c-acf9-809b3f40d7d7:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":100},\"ae2721ed-56a6-431c-acf9-809b3f40d7d7:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":116},\"ae2721ed-56a6-431c-acf9-809b3f40d7d7:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":9},\"ae2721ed-56a6-431c-acf9-809b3f40d7d7:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"g\"},\"ae2721ed-56a6-431c-acf9-809b3f40d7d7:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"cc9a6304-9754-41bb-a730-8af879c14f1c:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Brown rice\"},\"cc9a6304-9754-41bb-a730-8af879c14f1c:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":100},\"cc9a6304-9754-41bb-a730-8af879c14f1c:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":123},\"cc9a6304-9754-41bb-a730-8af879c14f1c:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":2.7},\"cc9a6304-9754-41bb-a730-8af879c14f1c:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"g\"},\"cc9a6304-9754-41bb-a730-8af879c14f1c:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"a029bdc9-a402-44a6-ae5a-3e50ecaf3494:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Chickpeas\"},\"a029bdc9-a402-44a6-ae5a-3e50ecaf3494:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":100},\"a029bdc9-a402-44a6-ae5a-3e50ecaf3494:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":164},\"a029bdc9-a402-44a6-ae5a-3e50ecaf3494:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":8.9},\"a029bdc9-a402-44a6-ae5a-3e50ecaf3494:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"g\"},\"a029bdc9-a402-44a6-ae5a-3e50ecaf3494:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"a08abf59-b834-45ce-a7f8-e0a18673d0fb:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Baby spinach\"},\"a08abf59-b834-45ce-a7f8-e0a18673d0fb:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":30},\"a08abf59-b834-45ce-a7f8-e0a18673d0fb:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":7},\"a08abf59-b834-45ce-a7f8-e0a18673d0fb:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":0.9},\"a08abf59-b834-45ce-a7f8-e0a18673d0fb:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"cup\"},\"a08abf59-b834-45ce-a7f8-e0a18673d0fb:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"bed44881-d83c-40f7-abc5-178ee59f6605:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Salmon\"},\"bed44881-d83c-40f7-abc5-178ee59f6605:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":100},\"bed44881-d83c-40f7-abc5-178ee59f6605:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":208},\"bed44881-d83c-40f7-abc5-178ee59f6605:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":20},\"bed44881-d83c-40f7-abc5-178ee59f6605:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"g\"},\"bed44881-d83c-40f7-abc5-178ee59f6605:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"f9a9f0b0-597e-47e8-bfd1-0cde7a9c2b18:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Avocado\"},\"f9a9f0b0-597e-47e8-bfd1-0cde7a9c2b18:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":100},\"f9a9f0b0-597e-47e8-bfd1-0cde7a9c2b18:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":160},\"f9a9f0b0-597e-47e8-bfd1-0cde7a9c2b18:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":2},\"f9a9f0b0-597e-47e8-bfd1-0cde7a9c2b18:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"g\"},\"f9a9f0b0-597e-47e8-bfd1-0cde7a9c2b18:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"63ce6dde-82a4-45fc-8198-3343117d2f34:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Olive oil\"},\"63ce6dde-82a4-45fc-8198-3343117d2f34:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":14},\"63ce6dde-82a4-45fc-8198-3343117d2f34:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":119},\"63ce6dde-82a4-45fc-8198-3343117d2f34:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":0},\"63ce6dde-82a4-45fc-8198-3343117d2f34:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"tbsp\"},\"63ce6dde-82a4-45fc-8198-3343117d2f34:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"e0173794-69e8-4876-8d3d-2e79d4883bc9:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Egg\"},\"e0173794-69e8-4876-8d3d-2e79d4883bc9:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":50},\"e0173794-69e8-4876-8d3d-2e79d4883bc9:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":72},\"e0173794-69e8-4876-8d3d-2e79d4883bc9:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":6.3},\"e0173794-69e8-4876-8d3d-2e79d4883bc9:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"each\"},\"e0173794-69e8-4876-8d3d-2e79d4883bc9:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"24e70e59-75e6-4ed4-a0e9-a577798ac9f5:309e6842-301d-496a-9d44-6c8e694ce432\":{\"value\":\"Tofu\"},\"24e70e59-75e6-4ed4-a0e9-a577798ac9f5:ec35efb5-7156-4a0b-8a34-963903250f18\":{\"value\":100},\"24e70e59-75e6-4ed4-a0e9-a577798ac9f5:8bcf467a-fc2d-44da-823a-a105052895a3\":{\"value\":144},\"24e70e59-75e6-4ed4-a0e9-a577798ac9f5:418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\":{\"value\":17},\"24e70e59-75e6-4ed4-a0e9-a577798ac9f5:91041a4d-a790-46e1-9ae8-c2a17ed9b289\":{\"value\":\"g\"},\"24e70e59-75e6-4ed4-a0e9-a577798ac9f5:e375dd80-c200-41c2-a805-86e42322746a\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"134a0e88-34eb-4670-a124-e40308ea84b1\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"columns\":[\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"3a2db250-a257-4ff7-b8a5-9632d48a35a3\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"bcc4277e-a796-4902-81f2-32a98e00d01c\",\"label\":\"A\",\"width\":145},{\"id\":\"70854d80-d076-4f0e-bee1-8cbaa1751792\",\"label\":\"B\",\"width\":145},{\"id\":\"c62e88bf-21bd-4298-b436-b8bdab664c02\",\"label\":\"C\",\"width\":145},{\"id\":\"b9d0d18d-20dc-407b-a45a-1e7c3a0ff59a\",\"label\":\"D\",\"width\":145},{\"id\":\"abf9a191-3001-41bb-8207-19f521fab83b\",\"label\":\"E\",\"width\":145},{\"id\":\"a742cd9f-49b2-493f-83b5-32ff64d6643a\",\"label\":\"F\",\"width\":145},{\"id\":\"6067ffb3-5e93-46a0-ac56-bf2339d38afe\",\"label\":\"G\",\"width\":145},{\"id\":\"185133ad-59df-4995-a9b1-651f114d49f8\",\"label\":\"H\",\"width\":145},{\"id\":\"d0926c76-8c41-4b66-ae3d-82dce7495eb9\",\"label\":\"I\",\"width\":145},{\"id\":\"fbebdf31-247e-4e22-8edf-b0fe48a3bdb2\",\"label\":\"J\",\"width\":145},{\"id\":\"513e4ea8-c742-4f51-a6a3-6611538adfe9\",\"label\":\"K\",\"width\":145},{\"id\":\"cf324e60-ff2a-45a6-b5e6-9cd18b87f329\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"46902e74-794c-4c2a-81cd-6e66bb3272d3\"},{\"id\":\"1993261c-e0cc-4dd8-b0be-ff3ece12ed1e\"},{\"id\":\"3759866f-f1f7-49b9-884e-91ff66758521\"},{\"id\":\"03664760-202c-4e08-9e12-30510fce7183\"},{\"id\":\"ddabb393-6b82-4223-b5fd-5274988d614b\"},{\"id\":\"576e7055-3aac-44c7-94b9-fd2691b6e286\"},{\"id\":\"e35e419e-7d79-4865-acce-9748f7ace7de\"},{\"id\":\"c0f312a2-6e8b-4b43-a3c7-a3229d4f2d70\"},{\"id\":\"771bd80d-1368-4ecb-908e-8cf97bfa59d9\"},{\"id\":\"0ebee290-79eb-4e45-901a-2dff5d8190a1\"},{\"id\":\"35ad201c-a87e-430a-9f5b-ea6c57f36fed\"},{\"id\":\"278561e0-ca59-48f3-9a17-dc46aabb6e8e\"},{\"id\":\"1043fd60-330d-416b-aeb8-01c7c0a771e2\"},{\"id\":\"955431b5-f245-4966-8c3f-8cc36dd1545a\"},{\"id\":\"3300a639-58f7-4531-b5c0-bad88a5c106e\"},{\"id\":\"bfef3a5c-57ca-483c-9ead-976a50886b2d\"},{\"id\":\"8b8d2f2a-cc93-41a2-8720-19c0cf636432\"},{\"id\":\"2ecbdd05-f714-4b0f-882b-260ddf3ac031\"},{\"id\":\"6d32e7c5-e8c2-47ad-8ffd-f4e4a38642bd\"},{\"id\":\"9f12c044-e800-48ab-99e9-7f8728ca59b8\"},{\"id\":\"b0f5c9e4-2492-45cb-a2dd-7db7391c49f8\"},{\"id\":\"045fbe12-63fe-474f-947d-9d171063577e\"},{\"id\":\"5ae13a2a-9600-4972-b07a-e08f25b32b21\"},{\"id\":\"03c08135-676f-4444-aa35-81e50e20ee86\"},{\"id\":\"728e1225-bbaa-4a27-9a53-22893223565f\"},{\"id\":\"719ec38d-89a0-48ec-acb1-230b5333c689\"},{\"id\":\"0389822f-c897-4c54-b3dc-c2a46af0c8f2\"},{\"id\":\"92c2ea5b-7783-462c-8a24-5694a354625c\"},{\"id\":\"329d1f8e-f5fa-4d0f-a2e0-eca09b0cf054\"},{\"id\":\"2d8d5257-eb5f-434f-b82b-bd542a06d4d4\"},{\"id\":\"782fae9b-7399-40cc-ba00-748701814174\"},{\"id\":\"38bb36cc-c04c-41b0-a32b-797dda1f977d\"},{\"id\":\"f670bdb2-7943-4936-9360-b45ea269f318\"},{\"id\":\"3a46b8cc-a66a-4ad5-9736-bd1708e5b9a1\"},{\"id\":\"06cd4d7d-2923-4219-b7ef-db60ca4c26cd\"},{\"id\":\"210fffbd-f4f5-401b-b8e8-b5e815d32b62\"},{\"id\":\"33124762-f001-4e3d-a87b-0588cc95eb51\"},{\"id\":\"e87ebcfc-4204-4721-9dab-b06555536743\"},{\"id\":\"8c57b298-38fa-4403-8b42-21b47d1aabbf\"},{\"id\":\"14e2fcc9-343b-4b59-b129-cee7e879eaae\"},{\"id\":\"b35dc0e3-7025-4353-8561-c807a6227282\"},{\"id\":\"e613e810-b111-41da-a6fd-ed62b4480fa6\"},{\"id\":\"2aae652f-01ee-48f7-a6cd-c30877c8dbb4\"},{\"id\":\"89665bca-15ae-4356-a14b-c260ab32aff6\"},{\"id\":\"4114cb56-5de6-47dd-b182-1866d62515ba\"},{\"id\":\"9f88b2e3-543c-4cdf-a2a3-366d62a20a4f\"},{\"id\":\"1e559ced-2ec1-4202-9c0c-7081cdaadc95\"},{\"id\":\"f251c057-8c7b-4012-8040-c84373474009\"},{\"id\":\"48727239-3b76-40e5-bf55-4224062f0a0d\"},{\"id\":\"a466bbe1-5820-4d31-9533-d8dfa418753a\"},{\"id\":\"4850c4cc-0db6-4579-abe0-d5e2225dac24\"},{\"id\":\"4d345b5a-b643-49b1-b4ea-43a9588ecd85\"},{\"id\":\"d6649955-e355-4fe5-9ba8-09db2f15d703\"},{\"id\":\"ad1a1a69-f21f-4e67-ad4d-8cdbe277c68c\"},{\"id\":\"533b790a-1ecf-404c-81fc-bca3cf0c6227\"},{\"id\":\"50e2d536-95ae-4329-bf7e-330a346aa611\"},{\"id\":\"3502e194-fd8a-42ee-9b7a-596671450349\"},{\"id\":\"eab23084-5180-43a0-bc81-2e04e5e41f30\"},{\"id\":\"b3d7abb9-abba-4706-b885-72d730fc3a4b\"},{\"id\":\"b2196e00-ce33-40df-a771-ff99b21260ea\"},{\"id\":\"6a8d75b7-2c73-4990-bf28-2811db234320\"},{\"id\":\"73a5fdd1-5e10-4bcc-a2e9-9811582ef037\"},{\"id\":\"e9947ca5-430e-4274-9c82-4e90e28dcdb4\"},{\"id\":\"ff951d6b-f0c9-465f-83c3-376bbf529c95\"},{\"id\":\"28412865-08f8-405c-83a7-d49dafaa3156\"},{\"id\":\"da677ec2-3c00-4898-b338-8ce4c55fe99c\"},{\"id\":\"b788c34d-5521-45c1-8527-e51f5ae70ea2\"},{\"id\":\"96ec32b9-7011-432a-9e5f-f06a45c3c136\"},{\"id\":\"655835bc-3a34-4ae6-8a91-70221040bd46\"},{\"id\":\"8d7c5946-a4b1-4f54-9862-b11306a5693d\"},{\"id\":\"cd326031-8fac-4a23-8f81-1f68000a483c\"},{\"id\":\"f2738f34-d021-40e5-b500-d2d69d1f0365\"},{\"id\":\"02ae123f-1c4a-4f72-b9e9-580d5b5126be\"},{\"id\":\"0d9d644a-d753-4f80-ac62-c75042c8a073\"},{\"id\":\"cc5784ef-314d-41f2-bf43-1d01abde2f9e\"},{\"id\":\"48191384-1595-415a-ba82-aa8ed7ababd5\"},{\"id\":\"8e5ebe46-3974-4d14-b8cd-3206f22aeaaf\"},{\"id\":\"ff5de2bf-df35-4e6a-bf1e-821c33ac1fb4\"},{\"id\":\"b747d787-bba1-4ace-b771-dfeaafc559e3\"},{\"id\":\"9fb5a830-853e-4525-ab73-13e8d942ab43\"},{\"id\":\"24fcbae6-fe6f-43ac-b52a-f0995d8d099f\"},{\"id\":\"4be96b6c-90ed-4b56-aad9-a8df23c8edd5\"},{\"id\":\"e62da72a-27e8-4935-8bfd-bc442808318b\"},{\"id\":\"7a02f30f-e342-443d-842a-ceaa0854a238\"},{\"id\":\"da069a65-c6d7-4d9c-85be-9732c9c6d1e2\"},{\"id\":\"4796f0a1-aa89-48fa-be3b-84a6f52ec42f\"},{\"id\":\"59a94d26-992e-4321-93ee-cd67ab748f0f\"},{\"id\":\"b018471e-9ce2-4e34-aa66-c6f41bcbae9a\"},{\"id\":\"9b03dcd1-3aa7-4f71-828f-d6c73f1397fd\"},{\"id\":\"bd2abf99-8d37-4769-a6e0-84644abb56fe\"},{\"id\":\"421d8cdb-b145-4324-a9fb-2df060f17fcd\"},{\"id\":\"b7f1c96a-7163-49a3-a306-ab2836690e41\"},{\"id\":\"259934b2-a689-4b1e-905c-3f3944b7acd9\"},{\"id\":\"04ab94a8-67fc-44df-b69e-594f7c5473bd\"},{\"id\":\"848c6838-4796-4f2a-909a-f4f34c67a50b\"},{\"id\":\"c4bdec3c-235c-45fc-bae7-0b838f424c52\"},{\"id\":\"0e1d0bae-ee03-47f6-8dce-da6c4b1f12dc\"},{\"id\":\"76eaa13d-6e1a-4e56-8daf-901015f3da4f\"},{\"id\":\"abdbf279-85cf-4417-a6fe-498d2d54ebf9\"},{\"id\":\"0ff9e8d1-3bf7-4362-b1b3-4c2af81a27e5\"}],\"cells\":{\"46902e74-794c-4c2a-81cd-6e66bb3272d3:bcc4277e-a796-4902-81f2-32a98e00d01c\":{\"value\":\"Meal\"},\"46902e74-794c-4c2a-81cd-6e66bb3272d3:70854d80-d076-4f0e-bee1-8cbaa1751792\":{\"value\":\"Ingredient\"},\"46902e74-794c-4c2a-81cd-6e66bb3272d3:c62e88bf-21bd-4298-b436-b8bdab664c02\":{\"value\":\"Amount (g)\"},\"46902e74-794c-4c2a-81cd-6e66bb3272d3:b9d0d18d-20dc-407b-a45a-1e7c3a0ff59a\":{\"value\":\"Calories\"},\"46902e74-794c-4c2a-81cd-6e66bb3272d3:abf9a191-3001-41bb-8207-19f521fab83b\":{\"value\":\"Notes\"},\"1993261c-e0cc-4dd8-b0be-ff3ece12ed1e:bcc4277e-a796-4902-81f2-32a98e00d01c\":{\"value\":\"Blueberry breakfast\"},\"1993261c-e0cc-4dd8-b0be-ff3ece12ed1e:70854d80-d076-4f0e-bee1-8cbaa1751792\":{\"value\":\"Rolled oats\"},\"1993261c-e0cc-4dd8-b0be-ff3ece12ed1e:c62e88bf-21bd-4298-b436-b8bdab664c02\":{\"value\":60},\"1993261c-e0cc-4dd8-b0be-ff3ece12ed1e:b9d0d18d-20dc-407b-a45a-1e7c3a0ff59a\":{\"value\":225},\"1993261c-e0cc-4dd8-b0be-ff3ece12ed1e:abf9a191-3001-41bb-8207-19f521fab83b\":{\"value\":\"Photo: breakfast-demo.png\"},\"3759866f-f1f7-49b9-884e-91ff66758521:bcc4277e-a796-4902-81f2-32a98e00d01c\":{\"value\":\"Blueberry breakfast\"},\"3759866f-f1f7-49b9-884e-91ff66758521:70854d80-d076-4f0e-bee1-8cbaa1751792\":{\"value\":\"Greek yogurt\"},\"3759866f-f1f7-49b9-884e-91ff66758521:c62e88bf-21bd-4298-b436-b8bdab664c02\":{\"value\":170},\"3759866f-f1f7-49b9-884e-91ff66758521:b9d0d18d-20dc-407b-a45a-1e7c3a0ff59a\":{\"value\":100},\"3759866f-f1f7-49b9-884e-91ff66758521:abf9a191-3001-41bb-8207-19f521fab83b\":{\"value\":\"High-protein breakfast\"},\"03664760-202c-4e08-9e12-30510fce7183:bcc4277e-a796-4902-81f2-32a98e00d01c\":{\"value\":\"Blueberry breakfast\"},\"03664760-202c-4e08-9e12-30510fce7183:70854d80-d076-4f0e-bee1-8cbaa1751792\":{\"value\":\"Blueberries\"},\"03664760-202c-4e08-9e12-30510fce7183:c62e88bf-21bd-4298-b436-b8bdab664c02\":{\"value\":80},\"03664760-202c-4e08-9e12-30510fce7183:b9d0d18d-20dc-407b-a45a-1e7c3a0ff59a\":{\"value\":46},\"03664760-202c-4e08-9e12-30510fce7183:abf9a191-3001-41bb-8207-19f521fab83b\":{\"value\":\"Fresh fruit\"},\"ddabb393-6b82-4223-b5fd-5274988d614b:bcc4277e-a796-4902-81f2-32a98e00d01c\":{\"value\":\"Lentil bowl\"},\"ddabb393-6b82-4223-b5fd-5274988d614b:70854d80-d076-4f0e-bee1-8cbaa1751792\":{\"value\":\"Red lentils\"},\"ddabb393-6b82-4223-b5fd-5274988d614b:c62e88bf-21bd-4298-b436-b8bdab664c02\":{\"value\":180},\"ddabb393-6b82-4223-b5fd-5274988d614b:b9d0d18d-20dc-407b-a45a-1e7c3a0ff59a\":{\"value\":209},\"ddabb393-6b82-4223-b5fd-5274988d614b:abf9a191-3001-41bb-8207-19f521fab83b\":{\"value\":\"Batch cooked\"},\"576e7055-3aac-44c7-94b9-fd2691b6e286:bcc4277e-a796-4902-81f2-32a98e00d01c\":{\"value\":\"Lentil bowl\"},\"576e7055-3aac-44c7-94b9-fd2691b6e286:70854d80-d076-4f0e-bee1-8cbaa1751792\":{\"value\":\"Baby spinach\"},\"576e7055-3aac-44c7-94b9-fd2691b6e286:c62e88bf-21bd-4298-b436-b8bdab664c02\":{\"value\":30},\"576e7055-3aac-44c7-94b9-fd2691b6e286:b9d0d18d-20dc-407b-a45a-1e7c3a0ff59a\":{\"value\":7},\"576e7055-3aac-44c7-94b9-fd2691b6e286:abf9a191-3001-41bb-8207-19f521fab83b\":{\"value\":\"Add after cooking\"},\"e35e419e-7d79-4865-acce-9748f7ace7de:bcc4277e-a796-4902-81f2-32a98e00d01c\":{\"value\":\"Salmon rice bowl\"},\"e35e419e-7d79-4865-acce-9748f7ace7de:70854d80-d076-4f0e-bee1-8cbaa1751792\":{\"value\":\"Salmon\"},\"e35e419e-7d79-4865-acce-9748f7ace7de:c62e88bf-21bd-4298-b436-b8bdab664c02\":{\"value\":150},\"e35e419e-7d79-4865-acce-9748f7ace7de:b9d0d18d-20dc-407b-a45a-1e7c3a0ff59a\":{\"value\":312},\"e35e419e-7d79-4865-acce-9748f7ace7de:abf9a191-3001-41bb-8207-19f521fab83b\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"cf49f291-e84f-4ec2-b368-785a50ae3e34\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"25a2e713-0f2e-42bb-b319-f55e4513ec4f\",\"label\":\"A\",\"width\":145},{\"id\":\"1574ca9f-7c1f-4b6c-a968-d19418409809\",\"label\":\"B\",\"width\":145},{\"id\":\"56629dfc-297e-4e58-b5c1-db90beede32a\",\"label\":\"C\",\"width\":145},{\"id\":\"55f16e8d-72d5-486f-9b6a-b1ff9b6c2a75\",\"label\":\"D\",\"width\":145},{\"id\":\"aec6b1e8-749b-498d-9d04-4b76e54f16ea\",\"label\":\"E\",\"width\":145},{\"id\":\"c34b469c-a0ee-4939-bd11-75b41ed81b21\",\"label\":\"F\",\"width\":145},{\"id\":\"5da9527e-d3fe-497c-893f-caa216fb3b44\",\"label\":\"G\",\"width\":145},{\"id\":\"67a759d1-9492-47af-beb0-bd9f59a4c0cf\",\"label\":\"H\",\"width\":145},{\"id\":\"3abdd688-8647-41a6-ae9b-4ab8ae29e036\",\"label\":\"I\",\"width\":145},{\"id\":\"d8e72284-e6bc-4ef4-b870-d2795ed76df7\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"d1bdd87c-e227-4cd8-a3ce-c8e615636279\"},{\"id\":\"05a172d9-a600-45ef-8fa1-8a1f112afa30\"},{\"id\":\"531a0366-c5c9-4162-98c1-bf84a4873b21\"},{\"id\":\"3f186339-4473-45f6-8e8b-371437b7806c\"},{\"id\":\"57f7e1bd-ac99-4b45-a139-2e4a599a58bc\"},{\"id\":\"32e74365-4426-4e13-b9f4-7ec3c42e9a08\"},{\"id\":\"1e356c87-69c6-45ba-9666-1173b8ff3a5e\"},{\"id\":\"6095841b-1dde-4c94-a255-3f3c60f2ca23\"},{\"id\":\"3b883adb-326e-4633-9030-38d084b80685\"},{\"id\":\"bf826da2-5959-4db7-bf14-107ca40e038a\"},{\"id\":\"4ed69e54-9dad-43f2-b7d6-75f28e0d0a42\"},{\"id\":\"056f2c81-95a5-4d27-bbca-e6d42ea214ed\"},{\"id\":\"150d45eb-4906-48d0-b1bd-809ac43acd1b\"},{\"id\":\"837eb441-6cf1-4db7-90f8-1e795f19bee8\"},{\"id\":\"dca3a8ba-7c6e-49ff-bc1c-6bde21240bf9\"},{\"id\":\"7613d621-e0bb-4e55-9316-fa139cdcda2e\"},{\"id\":\"48b44110-65f5-4d23-bee9-cb2bf4a86c71\"},{\"id\":\"ef1140cb-5216-49d6-b443-0c8a36bc0950\"},{\"id\":\"238f58d8-4727-491d-8ab0-95e4ea88b42a\"},{\"id\":\"eab84e3e-e297-4600-a3ac-343f6ca9ba39\"},{\"id\":\"a46fe8d6-746a-460b-b13e-6d1c107a8c5d\"},{\"id\":\"cd082f7b-3f61-4fff-ac3e-96427ddce553\"},{\"id\":\"3b5e03e6-bf61-4348-9f66-ff8db436775a\"},{\"id\":\"d4ea3463-076a-4d32-b3fd-10c6ecdde33c\"},{\"id\":\"6844315f-142e-4c59-a504-c51aa1c77daf\"},{\"id\":\"7b41578c-64e2-49e7-861e-6940f856d1ea\"},{\"id\":\"4e498b28-7d96-4b66-8abb-fecad2d80f1b\"},{\"id\":\"ae2a104d-5c81-4b60-93bd-39464d9ab3e5\"},{\"id\":\"4a33bc3d-f902-4b0f-b5f3-4d809d8ba884\"},{\"id\":\"c94443b5-18d6-4732-b504-ac522bf24c0b\"},{\"id\":\"4b606545-e4b5-4dc8-b496-041abbd0da9d\"},{\"id\":\"a39eca6c-338b-491c-8fed-a07fef321bc5\"},{\"id\":\"c3465501-8e11-4b39-8f1a-79b80f31ae8a\"},{\"id\":\"a24563dc-4f4f-4586-87cc-be7ddaf84470\"},{\"id\":\"8e964ce4-44b0-43bc-a8f6-3afe97609c45\"},{\"id\":\"53c04a0f-3578-4ec2-af73-ec562edffcd7\"},{\"id\":\"b3a2ed2c-338b-4c38-82f1-348fec5e3eb7\"},{\"id\":\"4368c863-1a9e-4e1f-9ba0-86e5b75c97a4\"},{\"id\":\"5acf1f12-922d-4e4c-a116-b6cf5fbf2785\"},{\"id\":\"3bf85186-c7ac-488a-b779-5e2698130742\"},{\"id\":\"0b246862-fb50-4fd8-8074-c126eb47dd4a\"},{\"id\":\"33c5cc8a-297d-4d5c-8397-20c088fd35ca\"},{\"id\":\"3fb71ec7-3774-42af-9e8e-02c37d0e8974\"},{\"id\":\"d4cb8db0-2fed-42b7-9d5b-c59eae7c69c5\"},{\"id\":\"732aae80-b3b9-48a8-8d58-98090295ce45\"},{\"id\":\"74b989fe-d3b1-4903-abae-ff9cb53c0546\"},{\"id\":\"3c347834-8653-4541-994d-d458717e1990\"},{\"id\":\"5d0dfd39-5e7a-45cc-bd96-36dd19cc2d39\"},{\"id\":\"2e3ce8fd-e7ac-4d2c-a82e-b381ffb38698\"},{\"id\":\"7d29e425-03ee-4bc4-91f3-b33da80144de\"},{\"id\":\"809ed50a-3d08-47c4-832c-7bdad51aaab4\"},{\"id\":\"9fd9053e-fb17-4589-87b3-5361cbdcead5\"},{\"id\":\"ca1238fe-0384-4d02-931b-5e1cec76b895\"},{\"id\":\"3fdfb1cc-eb59-44e5-a21e-18233fd360cd\"},{\"id\":\"775b07cb-79a1-482c-8fa1-448ee3bf3efe\"},{\"id\":\"1cf8be3b-7fe9-4fd9-97b5-5a9dc035608c\"},{\"id\":\"9d616027-542c-424b-9132-676c5e2c3d9e\"},{\"id\":\"9ee85e92-5902-4004-b79e-251674aceecb\"},{\"id\":\"f0dc4e5d-1383-4fd7-b642-d4ebe84a5de2\"},{\"id\":\"fa9c4d36-9977-4368-b011-6c779932b28f\"},{\"id\":\"84afa528-aa04-4f71-b1c1-25855e44fbcb\"},{\"id\":\"a9ef9636-3372-45b7-bebb-7d5b8862a5d3\"},{\"id\":\"23302b0f-0170-45c6-b3e7-2b3db52b315c\"},{\"id\":\"f9961cc6-c07f-4d36-8492-f75cf1beaa9f\"},{\"id\":\"fb967a9e-85e3-46cf-aa4c-89e39648a9ba\"},{\"id\":\"0a53fe62-a793-4216-b2cd-6e3df92b1767\"},{\"id\":\"8851a77a-73f4-47f4-98a1-e11d60e2baed\"},{\"id\":\"f156764d-38a1-4597-966d-34a0ff648476\"},{\"id\":\"0610c8e6-69ac-416d-913e-6628d5f3afeb\"},{\"id\":\"522c09cb-d548-46af-80e3-b3c498a0da42\"},{\"id\":\"4236db8e-7127-4e7e-99bc-b6c3a8f350f8\"},{\"id\":\"971ecc88-a68a-49ff-817e-630086b1cf12\"},{\"id\":\"f5cdbdb9-4fc1-46e6-9b24-68f47ea9f97b\"},{\"id\":\"f9eb355a-92f7-43dd-8b22-fbaefb2d4366\"},{\"id\":\"2b983c65-a1a3-40ac-8247-d4a76cc9567b\"},{\"id\":\"dc422443-190f-47b9-bb95-6861abc55c07\"},{\"id\":\"e3f24dbb-1cb1-4aaf-83ea-564f1fa2439b\"},{\"id\":\"fac2d4d7-6d7f-471a-8dc1-31c2ccc1e95d\"},{\"id\":\"89b86afa-5088-4ea6-a9c6-5a0ceda39fc4\"},{\"id\":\"1395e57c-779e-4e60-84d7-fa70e3f80cf8\"}],\"cells\":{\"d1bdd87c-e227-4cd8-a3ce-c8e615636279:25a2e713-0f2e-42bb-b319-f55e4513ec4f\":{\"value\":\"Date\"},\"d1bdd87c-e227-4cd8-a3ce-c8e615636279:1574ca9f-7c1f-4b6c-a968-d19418409809\":{\"value\":\"Food\"},\"d1bdd87c-e227-4cd8-a3ce-c8e615636279:56629dfc-297e-4e58-b5c1-db90beede32a\":{\"value\":\"Amount (g)\"},\"d1bdd87c-e227-4cd8-a3ce-c8e615636279:55f16e8d-72d5-486f-9b6a-b1ff9b6c2a75\":{\"value\":\"Calories\"},\"d1bdd87c-e227-4cd8-a3ce-c8e615636279:aec6b1e8-749b-498d-9d04-4b76e54f16ea\":{\"value\":\"Protein (g)\"},\"d1bdd87c-e227-4cd8-a3ce-c8e615636279:c34b469c-a0ee-4939-bd11-75b41ed81b21\":{\"value\":\"Notes\"},\"05a172d9-a600-45ef-8fa1-8a1f112afa30:25a2e713-0f2e-42bb-b319-f55e4513ec4f\":{\"value\":\"2026-11-28\"},\"05a172d9-a600-45ef-8fa1-8a1f112afa30:1574ca9f-7c1f-4b6c-a968-d19418409809\":{\"value\":\"Blueberry breakfast\"},\"05a172d9-a600-45ef-8fa1-8a1f112afa30:56629dfc-297e-4e58-b5c1-db90beede32a\":{\"value\":310},\"05a172d9-a600-45ef-8fa1-8a1f112afa30:55f16e8d-72d5-486f-9b6a-b1ff9b6c2a75\":{\"value\":371},\"05a172d9-a600-45ef-8fa1-8a1f112afa30:aec6b1e8-749b-498d-9d04-4b76e54f16ea\":{\"value\":23},\"05a172d9-a600-45ef-8fa1-8a1f112afa30:c34b469c-a0ee-4939-bd11-75b41ed81b21\":{\"value\":\"Breakfast\"},\"531a0366-c5c9-4162-98c1-bf84a4873b21:25a2e713-0f2e-42bb-b319-f55e4513ec4f\":{\"value\":\"2026-11-28\"},\"531a0366-c5c9-4162-98c1-bf84a4873b21:1574ca9f-7c1f-4b6c-a968-d19418409809\":{\"value\":\"Lentil bowl\"},\"531a0366-c5c9-4162-98c1-bf84a4873b21:56629dfc-297e-4e58-b5c1-db90beede32a\":{\"value\":210},\"531a0366-c5c9-4162-98c1-bf84a4873b21:55f16e8d-72d5-486f-9b6a-b1ff9b6c2a75\":{\"value\":216},\"531a0366-c5c9-4162-98c1-bf84a4873b21:aec6b1e8-749b-498d-9d04-4b76e54f16ea\":{\"value\":17},\"531a0366-c5c9-4162-98c1-bf84a4873b21:c34b469c-a0ee-4939-bd11-75b41ed81b21\":{\"value\":\"Lunch\"},\"3f186339-4473-45f6-8e8b-371437b7806c:25a2e713-0f2e-42bb-b319-f55e4513ec4f\":{\"value\":\"2026-11-27\"},\"3f186339-4473-45f6-8e8b-371437b7806c:1574ca9f-7c1f-4b6c-a968-d19418409809\":{\"value\":\"Salmon rice bowl\"},\"3f186339-4473-45f6-8e8b-371437b7806c:56629dfc-297e-4e58-b5c1-db90beede32a\":{\"value\":350},\"3f186339-4473-45f6-8e8b-371437b7806c:55f16e8d-72d5-486f-9b6a-b1ff9b6c2a75\":{\"value\":558},\"3f186339-4473-45f6-8e8b-371437b7806c:aec6b1e8-749b-498d-9d04-4b76e54f16ea\":{\"value\":35},\"3f186339-4473-45f6-8e8b-371437b7806c:c34b469c-a0ee-4939-bd11-75b41ed81b21\":{\"value\":\"Dinner\"},\"57f7e1bd-ac99-4b45-a139-2e4a599a58bc:25a2e713-0f2e-42bb-b319-f55e4513ec4f\":{\"value\":\"2026-11-27\"},\"57f7e1bd-ac99-4b45-a139-2e4a599a58bc:1574ca9f-7c1f-4b6c-a968-d19418409809\":{\"value\":\"Greek yogurt\"},\"57f7e1bd-ac99-4b45-a139-2e4a599a58bc:56629dfc-297e-4e58-b5c1-db90beede32a\":{\"value\":170},\"57f7e1bd-ac99-4b45-a139-2e4a599a58bc:55f16e8d-72d5-486f-9b6a-b1ff9b6c2a75\":{\"value\":100},\"57f7e1bd-ac99-4b45-a139-2e4a599a58bc:aec6b1e8-749b-498d-9d04-4b76e54f16ea\":{\"value\":17},\"57f7e1bd-ac99-4b45-a139-2e4a599a58bc:c34b469c-a0ee-4939-bd11-75b41ed81b21\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"b28b96cf-9c0d-4007-9ad1-4dd9c51b06b9\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"c7199dd4-d801-495a-a189-8413de7178db\",\"label\":\"A\",\"width\":145},{\"id\":\"7fa86db1-f229-43d3-965c-d9a093cd1fe7\",\"label\":\"B\",\"width\":145},{\"id\":\"da28daa3-db73-4e18-b8d9-31262b0859d6\",\"label\":\"C\",\"width\":145},{\"id\":\"d332f510-13cf-40f5-8e72-ff6f89f70eee\",\"label\":\"D\",\"width\":145},{\"id\":\"961902e2-6652-4805-aeff-14c21394b7fc\",\"label\":\"E\",\"width\":145},{\"id\":\"1b60e575-98b8-4093-b4d8-e47b7c3fbd42\",\"label\":\"F\",\"width\":145},{\"id\":\"4a0f8e8a-3aff-478a-b993-049607f00ed7\",\"label\":\"G\",\"width\":145},{\"id\":\"7336592c-f70b-452c-94de-11ee4dddb863\",\"label\":\"H\",\"width\":145},{\"id\":\"c4a73676-e12a-4f76-963e-78ba211011e5\",\"label\":\"I\",\"width\":145},{\"id\":\"13554566-033f-49bc-ab17-2a0c698022b0\",\"label\":\"J\",\"width\":145},{\"id\":\"58cda88c-8b72-44e9-b516-c964d4d44b87\",\"label\":\"K\",\"width\":145},{\"id\":\"0944c796-a5c4-464c-af42-21dd71705623\",\"label\":\"L\",\"width\":145},{\"id\":\"4466dd39-b2d1-4e12-a36a-342401468381\",\"label\":\"M\",\"width\":145},{\"id\":\"74c9198a-b4b2-425b-982d-3047fcdbe1c3\",\"label\":\"N\",\"width\":145},{\"id\":\"1b68790b-2238-4997-ae60-537738eeb996\",\"label\":\"O\",\"width\":145},{\"id\":\"889ee6e2-e7ac-4e56-ba38-2c59d42d5b9e\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"75d61abd-d933-4304-be15-4134ea30bda5\"},{\"id\":\"1521e1ba-cdde-4f4c-b8c8-f82a009abdcf\"},{\"id\":\"7d10a3ed-e98c-4ed8-b3ba-fd8386ce195f\"},{\"id\":\"693aa3d6-6045-40d5-9182-29a64d8512a3\"},{\"id\":\"3062f00e-7645-4d56-b703-80d05d79949f\"},{\"id\":\"36f731ab-895f-494b-b29a-5525a3763671\"},{\"id\":\"74f75d87-dca7-4109-b055-87bdbc305093\"},{\"id\":\"44d498ad-7f21-46bb-8bb6-d52dcf0c7d06\"},{\"id\":\"2d7a54e8-34fb-4991-8df4-4466cae709d7\"},{\"id\":\"b5090beb-85d1-41b5-8cd6-40dcc23b2e73\"},{\"id\":\"fd21c588-992e-4813-94f4-60482aa1eea6\"},{\"id\":\"adc93e7d-d98b-4c96-b821-f43dba2abb69\"},{\"id\":\"a33ae643-b93c-4c97-9a63-cbc38a005eb9\"},{\"id\":\"f0f0cd19-b84b-4c6c-a3f8-b5224c763ea5\"},{\"id\":\"2c2a258d-ec19-44cc-81c5-655c0a05ca75\"},{\"id\":\"c8613d16-6bef-42fa-9083-e8199a3642dd\"},{\"id\":\"3d840a5c-23d3-47b1-a60f-7a98d0bdb6cc\"},{\"id\":\"2649dc9e-0850-479e-97d5-69e5e8c9cf00\"},{\"id\":\"79a0abf8-3486-48b6-898a-32cb46e1ddb1\"},{\"id\":\"0b833cfa-38ca-45be-b450-da7f5c53dffd\"},{\"id\":\"bf3a9844-71b1-4a23-94f0-8a9fd6c78149\"},{\"id\":\"de674859-9483-45d4-a56d-e7d80510d650\"},{\"id\":\"fd231d07-ed93-485c-b246-c9c883c436e5\"},{\"id\":\"fc1e00cf-119f-4140-9061-1e209e2d2d5b\"},{\"id\":\"8bb6dc3c-27bd-4830-b267-bdd32e0dff34\"},{\"id\":\"3d9b0a70-6428-43b6-9846-c1aa91ee388d\"},{\"id\":\"a79fd22e-fc89-43d5-ae56-3e53b4198b76\"},{\"id\":\"ade64334-594b-474c-a75c-3a4ddc3d1cef\"},{\"id\":\"5ea1e074-dbd4-4a44-b217-255787813376\"},{\"id\":\"027c2a11-bbf9-4df7-8592-0801ba84f975\"},{\"id\":\"e7857ca5-4b5b-4979-9fe7-944807e31fc1\"},{\"id\":\"aafd9bb2-c044-4c0b-8913-45f203e85d62\"},{\"id\":\"9dd4bb20-a526-4dca-a151-6b4d91d0ab9b\"},{\"id\":\"df54417c-6bc7-41d2-99d9-bfd66c9992f5\"},{\"id\":\"89576b67-e76a-43d6-b2f3-cc1f44a6275c\"},{\"id\":\"9106428c-020a-4093-9cab-ac748f1eac7c\"},{\"id\":\"ac24d72b-e3d2-478a-8a0c-84845cb8a365\"},{\"id\":\"e4ced33c-17c8-454c-99da-e33cdc895a7a\"},{\"id\":\"cbaefbec-4d5b-4772-a2ff-37b5ed547d7f\"},{\"id\":\"bb23a4dc-b418-4214-907a-d9bfe4eb07be\"},{\"id\":\"390a5b39-9f84-4244-ba41-726ab107b01a\"},{\"id\":\"f9a872e3-2920-4c92-8647-7ee60625c193\"},{\"id\":\"40dfa58c-d94d-4a78-83d0-58e33107121f\"},{\"id\":\"88f650e7-f7ce-4fe3-b893-02b42c0598d3\"},{\"id\":\"7e425452-c923-46b4-b8f1-dd4403c98ed1\"},{\"id\":\"53792a35-5df7-44ed-b869-63f0945bcdf7\"},{\"id\":\"fd8b0bd4-c19d-4255-90c8-5d241f10122c\"},{\"id\":\"9e80689f-42b8-4699-bd16-9582de8b439c\"},{\"id\":\"f1d7a036-1773-49c4-99dd-3a3dc97bf804\"},{\"id\":\"4d927b2f-c27d-4452-95b2-4b15b5d85be3\"},{\"id\":\"695258ab-2ac3-4be3-a975-fa7d7a96459b\"},{\"id\":\"555fbfc4-f6b1-4eab-b0da-32e57656b15e\"},{\"id\":\"cfd850fe-726f-4dac-8f82-7238c33a90a3\"},{\"id\":\"b9d983b4-76a1-495f-a42e-4d3765a886e5\"},{\"id\":\"628740c2-bf62-4d84-9afb-bb03999f72cf\"},{\"id\":\"f0339188-7137-4d9c-8e38-b9ac007484c0\"},{\"id\":\"4e9e537c-827e-496c-89b8-1cfde2123656\"},{\"id\":\"79fc1a7b-ae34-43f2-98f2-64361ee92061\"},{\"id\":\"5c5d46e5-a7b0-4516-a788-b51dd8113313\"},{\"id\":\"a6f6fdd2-b311-4ec3-bb8d-0f68b7f554c8\"},{\"id\":\"3e5f2cc7-e2e4-4ecb-b901-e53ef4c56308\"},{\"id\":\"0135670d-9dc1-430c-882b-6785a9317310\"},{\"id\":\"09ebbb9a-cc93-4246-ae7a-a7535e91611e\"},{\"id\":\"8bee6dc0-de4c-4045-be0e-dfdf8d7f5889\"},{\"id\":\"e17aa81e-846a-4e7a-9dc2-8ade7ba56c14\"},{\"id\":\"ce9ec481-be50-4573-ad53-f949ebcb07cf\"},{\"id\":\"ee487688-0cdf-4e68-bdb8-118db3059b4f\"},{\"id\":\"e11f72b7-7908-400d-9486-b6a0b2a7f6a1\"},{\"id\":\"f83c6e56-207b-4c9a-9d89-9c65487a40e5\"},{\"id\":\"46c66a60-e1ee-4176-93f1-10360e87f926\"},{\"id\":\"40b90cbf-38b9-40db-9855-f1b76915ff22\"},{\"id\":\"1525f8c3-88e1-4c06-9e30-17353031b976\"},{\"id\":\"8ae83189-5c6e-4f1c-8272-2fc4cdb3803c\"},{\"id\":\"d57b3934-d30b-4511-bbdb-73012e962fe9\"},{\"id\":\"30f62c06-40d2-43dc-8086-a010446f858f\"},{\"id\":\"ad7d0f27-9c4d-4b3c-bd3e-bb30a980f9da\"},{\"id\":\"896902f6-2ef1-4891-9ea1-6857a97a10bb\"},{\"id\":\"c9426132-a8ae-4bc1-9208-8e7e830a18ac\"},{\"id\":\"a551cd21-fbec-436b-bd2b-1627a19795df\"},{\"id\":\"f19ff0f2-9c30-4e96-9c9e-828ead9ad3a7\"},{\"id\":\"fc2e161e-c0c1-49b7-8c76-c7908d0dbece\"},{\"id\":\"82d73db7-409e-4a18-aa6c-c64a0461224c\"},{\"id\":\"de0b2cda-17f1-4fe3-bf7d-6a8ec2cededa\"},{\"id\":\"b1b6bfd3-5469-40ec-a397-d17dfeaf6731\"},{\"id\":\"1581284d-2754-409a-9f9d-4803d3456fb0\"},{\"id\":\"b7770ffc-8607-488b-be5c-f0ca991f41ab\"},{\"id\":\"65889efe-4a18-4b1d-a81e-6050225d7a31\"},{\"id\":\"8e864303-ee1e-42ab-b7e5-24a9e3a53e39\"},{\"id\":\"86abfdf6-7cca-4e91-8ece-1b9eb4a7d778\"},{\"id\":\"d2a74ac4-3671-40af-9bbe-548fcca12910\"},{\"id\":\"2c4ff56b-1dd9-4cd1-b526-483a63a6e1a3\"},{\"id\":\"7cd0f694-fba7-4009-8114-298f2db91f7f\"},{\"id\":\"4c40c8f3-f901-4c77-b539-969c117f598e\"},{\"id\":\"98aad4a5-202a-4a40-ac27-b01aa7abcc57\"},{\"id\":\"009f4c50-8fc6-42b3-b09c-6e9d6484d0f6\"},{\"id\":\"00e67ff8-6de3-4e58-92f6-63596f93e18f\"},{\"id\":\"e554c05e-ace1-4014-9657-b980417a558f\"},{\"id\":\"4db814b9-7a0e-480f-b315-576cf6376ba8\"},{\"id\":\"b60cf3c4-e22e-4dd9-99ee-0df3bd2de95f\"},{\"id\":\"05f01424-992b-4fc8-a8d0-97577b4f6fbf\"}],\"cells\":{\"75d61abd-d933-4304-be15-4134ea30bda5:c7199dd4-d801-495a-a189-8413de7178db\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"7d10a3ed-e98c-4ed8-b3ba-fd8386ce195f:c7199dd4-d801-495a-a189-8413de7178db\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"3062f00e-7645-4d56-b703-80d05d79949f:c7199dd4-d801-495a-a189-8413de7178db\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"3c1d4405-f598-4c22-9e62-e53f0301c8f1\",\"columns\":[\"ed35dd64-dc8d-404d-bd3b-a43c9a448ddb\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"b45a8df9-8ef5-47ab-9ac3-2d21aa2d4185\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"26a78a92-5a41-41d4-95b9-9d0341c633e5\",\"label\":\"A\",\"width\":145},{\"id\":\"b5974552-e316-4f3d-beee-35eabc65d366\",\"label\":\"B\",\"width\":145},{\"id\":\"055623a4-d4f6-4f69-adea-0d604d15dc69\",\"label\":\"C\",\"width\":145},{\"id\":\"e127e57c-5b11-4c55-9686-d2900f24b88b\",\"label\":\"D\",\"width\":145},{\"id\":\"422a2857-7285-4149-a8c5-41891eea88bd\",\"label\":\"E\",\"width\":145},{\"id\":\"3f6892af-95cf-45cf-93a7-875604fba902\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"2efcafc0-e1cf-4d8d-b748-622eac249e49\"},{\"id\":\"6ee4ad8b-b6fd-4f06-9113-17c3477fa0d4\"},{\"id\":\"1af9a8af-0525-4318-b507-83ed3ba8d07d\"},{\"id\":\"077c48f3-1df6-44a8-84f5-61f2e31fbf20\"},{\"id\":\"41d14ccd-7d1b-4931-8413-cc3b3e92cda2\"},{\"id\":\"7ae5b64c-1d32-4965-a888-afc73a982f4d\"},{\"id\":\"5e0b11fa-5ec5-40a1-acca-456b689800a7\"},{\"id\":\"a1352049-a885-4af8-9d21-6af717f5d94c\"},{\"id\":\"4a3a6768-b291-43f8-9c86-5a019fb76938\"},{\"id\":\"1ac60d07-2d46-4888-911d-652d2ac42fba\"},{\"id\":\"24b1eeb9-3dd3-4bcc-9e05-bba211f89f9c\"},{\"id\":\"4659ecd6-dc2a-468f-9ef6-392c21a53a8b\"},{\"id\":\"50b49d99-6793-4919-8eb9-b54027faea1e\"},{\"id\":\"b88f7344-6746-4db5-8c90-ff999bea641e\"},{\"id\":\"d246363c-de75-4aae-ac59-c75561b8e4a7\"},{\"id\":\"9d3409f6-8969-4faf-9dda-50fbe7d75fd5\"},{\"id\":\"01256eef-8598-4c32-b761-d264bffc918f\"},{\"id\":\"0a964a35-f626-4122-9910-323abce3e38c\"},{\"id\":\"56c5c0db-96ff-4659-95f0-c888e6771c27\"},{\"id\":\"f64b0d27-a1af-4e7b-93ae-ac930ce5cc86\"}],\"cells\":{\"2efcafc0-e1cf-4d8d-b748-622eac249e49:26a78a92-5a41-41d4-95b9-9d0341c633e5\":{\"value\":\"Unit\"},\"2efcafc0-e1cf-4d8d-b748-622eac249e49:b5974552-e316-4f3d-beee-35eabc65d366\":{\"value\":\"Grams\"},\"6ee4ad8b-b6fd-4f06-9113-17c3477fa0d4:26a78a92-5a41-41d4-95b9-9d0341c633e5\":{\"value\":\"g\"},\"6ee4ad8b-b6fd-4f06-9113-17c3477fa0d4:b5974552-e316-4f3d-beee-35eabc65d366\":{\"value\":1},\"1af9a8af-0525-4318-b507-83ed3ba8d07d:26a78a92-5a41-41d4-95b9-9d0341c633e5\":{\"value\":\"tbsp\"},\"1af9a8af-0525-4318-b507-83ed3ba8d07d:b5974552-e316-4f3d-beee-35eabc65d366\":{\"value\":14},\"077c48f3-1df6-44a8-84f5-61f2e31fbf20:26a78a92-5a41-41d4-95b9-9d0341c633e5\":{\"value\":\"cup\"},\"077c48f3-1df6-44a8-84f5-61f2e31fbf20:b5974552-e316-4f3d-beee-35eabc65d366\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"885472c7-7694-4a2e-bc8e-09a66c9324ae\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"7502d6fd-fdb0-45d8-b34b-84c3262e0554\",\"label\":\"A\",\"width\":145},{\"id\":\"c3b242b4-04e2-48d8-818f-4110be4a4fc5\",\"label\":\"B\",\"width\":145},{\"id\":\"c5b09909-7e2b-4146-bbd8-dec1897bcea8\",\"label\":\"C\",\"width\":145},{\"id\":\"9dfac384-56ba-4eb2-9ba9-ea34d119ad0e\",\"label\":\"D\",\"width\":145},{\"id\":\"48635a2e-6b98-4ef8-be0a-70b4e634beaf\",\"label\":\"E\",\"width\":145},{\"id\":\"ca71352d-1f66-42f3-8f63-3b62ac5779ae\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"8095cdd6-b767-4d08-a3c0-820d7de6a75a\"},{\"id\":\"f5492426-9759-4f44-9050-75dc678d03bb\"},{\"id\":\"2416ae83-73a1-4634-b179-fdf8a002e6d4\"},{\"id\":\"5ec092bb-cef9-4b60-9908-b13c2cee87e5\"},{\"id\":\"d7c78c7a-51b5-4fa7-80d2-bad742b7a2d7\"},{\"id\":\"0b2624f3-fe9c-4212-9169-a3856333e7fe\"},{\"id\":\"7b1da472-621b-4293-a9fd-1f55380aaf93\"},{\"id\":\"e8f419fa-b4a3-4467-8a47-f7db03f016c1\"},{\"id\":\"fb0f3d54-dd84-40d7-8db9-9e2297f651cd\"},{\"id\":\"0ca6f38c-8b4e-4337-a7e6-cb73043604fa\"},{\"id\":\"8c149f81-2162-4c7d-a7df-1c29a38ac948\"},{\"id\":\"29081399-4485-4821-b50f-ceea11f46502\"},{\"id\":\"fdb6f85c-e60b-45d6-add0-424dd5b13526\"},{\"id\":\"cd476d88-6f7c-4b6f-b0e7-9bf4d917e623\"},{\"id\":\"bde38ab7-65bd-459a-a276-37002a83415a\"},{\"id\":\"db142980-da52-4bc7-928e-7ffc40653c34\"},{\"id\":\"fbc092ea-fab9-4365-8e06-714091ef90e6\"},{\"id\":\"97f90a62-d7ec-4698-8ad3-7558494f8c8c\"},{\"id\":\"7711cc2a-c6e1-498d-a736-0797c36b71d7\"},{\"id\":\"213f28ba-abcb-48ea-8d5b-0d1ee91d618f\"}],\"cells\":{\"8095cdd6-b767-4d08-a3c0-820d7de6a75a:7502d6fd-fdb0-45d8-b34b-84c3262e0554\":{\"value\":\"Group\"},\"8095cdd6-b767-4d08-a3c0-820d7de6a75a:c3b242b4-04e2-48d8-818f-4110be4a4fc5\":{\"value\":\"Example\"},\"f5492426-9759-4f44-9050-75dc678d03bb:7502d6fd-fdb0-45d8-b34b-84c3262e0554\":{\"value\":\"Grains\"},\"f5492426-9759-4f44-9050-75dc678d03bb:c3b242b4-04e2-48d8-818f-4110be4a4fc5\":{\"value\":\"Rolled oats\"},\"2416ae83-73a1-4634-b179-fdf8a002e6d4:7502d6fd-fdb0-45d8-b34b-84c3262e0554\":{\"value\":\"Protein\"},\"2416ae83-73a1-4634-b179-fdf8a002e6d4:c3b242b4-04e2-48d8-818f-4110be4a4fc5\":{\"value\":\"Tofu\"},\"5ec092bb-cef9-4b60-9908-b13c2cee87e5:7502d6fd-fdb0-45d8-b34b-84c3262e0554\":{\"value\":\"Vegetables\"},\"5ec092bb-cef9-4b60-9908-b13c2cee87e5:c3b242b4-04e2-48d8-818f-4110be4a4fc5\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"f1b3ecc1-32a7-4ff4-8fbd-04e8a2ab36d7\",\"name\":\"Ingredients\",\"sheet\":\"1e02dc22-63d7-411f-ab71-cdd6aaecbf5d\",\"header\":\"915a2aef-5e70-40d2-b47a-eff5bec97a85\",\"columns\":[{\"id\":\"ec19d8df-64ba-4493-8dbb-b3cd508e8844\",\"name\":\"Ingredient\",\"column\":\"309e6842-301d-496a-9d44-6c8e694ce432\"},{\"id\":\"d0fcb7bb-8ada-4004-b648-253cc3f276e7\",\"name\":\"Serving (g)\",\"column\":\"ec35efb5-7156-4a0b-8a34-963903250f18\"},{\"id\":\"134a0e88-34eb-4670-a124-e40308ea84b1\",\"name\":\"Calories (kcal)\",\"column\":\"8bcf467a-fc2d-44da-823a-a105052895a3\"},{\"id\":\"f659470a-dedd-4282-af95-3f9d08061b1b\",\"name\":\"Protein (g)\",\"column\":\"418a785c-9c3c-4cd0-ad3e-6dbe2c84b26d\"},{\"id\":\"f3d862a4-a748-493e-8a94-59a4626d4a01\",\"name\":\"Conversion Unit\",\"column\":\"91041a4d-a790-46e1-9ae8-c2a17ed9b289\"},{\"id\":\"b0190a94-c81d-4655-bc3d-b0f9cf2177dc\",\"name\":\"Calories per g\",\"column\":\"e375dd80-c200-41c2-a805-86e42322746a\"}],\"rows\":[\"49a63f1c-058d-49b6-b456-17da0c076be4\",\"73c3dfa2-87c9-481f-8943-4a3f4ce49f0c\",\"77807ea5-0b61-472a-b699-1e73dddf4d8e\",\"ae2721ed-56a6-431c-acf9-809b3f40d7d7\",\"cc9a6304-9754-41bb-a730-8af879c14f1c\",\"a029bdc9-a402-44a6-ae5a-3e50ecaf3494\",\"a08abf59-b834-45ce-a7f8-e0a18673d0fb\",\"bed44881-d83c-40f7-abc5-178ee59f6605\",\"f9a9f0b0-597e-47e8-bfd1-0cde7a9c2b18\",\"63ce6dde-82a4-45fc-8198-3343117d2f34\",\"e0173794-69e8-4876-8d3d-2e79d4883bc9\",\"24e70e59-75e6-4ed4-a0e9-a577798ac9f5\"]},{\"id\":\"4a4be35e-b7a4-4f96-9494-b38ff7960a43\",\"name\":\"Meals\",\"sheet\":\"3a2db250-a257-4ff7-b8a5-9632d48a35a3\",\"header\":\"46902e74-794c-4c2a-81cd-6e66bb3272d3\",\"columns\":[{\"id\":\"203600d8-144a-4972-a096-f666e9ab991a\",\"name\":\"Meal\",\"column\":\"bcc4277e-a796-4902-81f2-32a98e00d01c\"},{\"id\":\"0dc261a8-82d0-47ab-91f3-98851da76559\",\"name\":\"Ingredient\",\"column\":\"70854d80-d076-4f0e-bee1-8cbaa1751792\"},{\"id\":\"1d03331f-0a53-4831-ad93-8577fd07b8f2\",\"name\":\"Amount (g)\",\"column\":\"c62e88bf-21bd-4298-b436-b8bdab664c02\"},{\"id\":\"a655a8df-8d7a-40f6-99da-767736134e6f\",\"name\":\"Calories\",\"column\":\"b9d0d18d-20dc-407b-a45a-1e7c3a0ff59a\"},{\"id\":\"f72818cd-9efa-40cb-a98c-5d01edb76b56\",\"name\":\"Notes\",\"column\":\"abf9a191-3001-41bb-8207-19f521fab83b\"}],\"rows\":[\"1993261c-e0cc-4dd8-b0be-ff3ece12ed1e\",\"3759866f-f1f7-49b9-884e-91ff66758521\",\"03664760-202c-4e08-9e12-30510fce7183\",\"ddabb393-6b82-4223-b5fd-5274988d614b\",\"576e7055-3aac-44c7-94b9-fd2691b6e286\",\"e35e419e-7d79-4865-acce-9748f7ace7de\"]},{\"id\":\"8ece55bf-e2d4-4c6a-90c8-3e90417234a7\",\"name\":\"Master\",\"sheet\":\"cf49f291-e84f-4ec2-b368-785a50ae3e34\",\"header\":\"d1bdd87c-e227-4cd8-a3ce-c8e615636279\",\"columns\":[{\"id\":\"f169cd7f-c900-4cf8-8ef5-82d53e5c4d4c\",\"name\":\"Date\",\"column\":\"25a2e713-0f2e-42bb-b319-f55e4513ec4f\"},{\"id\":\"b429b28f-b4a2-4e50-82a4-1fe33eb484f0\",\"name\":\"Food\",\"column\":\"1574ca9f-7c1f-4b6c-a968-d19418409809\"},{\"id\":\"ccddea2f-83b8-4f54-ab63-77b718b8ad72\",\"name\":\"Amount (g)\",\"column\":\"56629dfc-297e-4e58-b5c1-db90beede32a\"},{\"id\":\"25daceee-5a7e-414a-9c35-b3804f78e694\",\"name\":\"Calories\",\"column\":\"55f16e8d-72d5-486f-9b6a-b1ff9b6c2a75\"},{\"id\":\"4120afd1-fadd-4224-aa37-61d4f86a4ccb\",\"name\":\"Protein (g)\",\"column\":\"aec6b1e8-749b-498d-9d04-4b76e54f16ea\"},{\"id\":\"031acfad-e823-448a-93a2-f4eb928faf1e\",\"name\":\"Notes\",\"column\":\"c34b469c-a0ee-4939-bd11-75b41ed81b21\"}],\"rows\":[\"05a172d9-a600-45ef-8fa1-8a1f112afa30\",\"531a0366-c5c9-4162-98c1-bf84a4873b21\",\"3f186339-4473-45f6-8e8b-371437b7806c\",\"57f7e1bd-ac99-4b45-a139-2e4a599a58bc\"]},{\"id\":\"5e299cd7-2071-4214-95e7-2e8e88bafa67\",\"name\":\"Units\",\"sheet\":\"b45a8df9-8ef5-47ab-9ac3-2d21aa2d4185\",\"header\":\"2efcafc0-e1cf-4d8d-b748-622eac249e49\",\"columns\":[{\"id\":\"9f4b3e28-5c1a-4285-8964-d397a8635e7d\",\"name\":\"Unit\",\"column\":\"26a78a92-5a41-41d4-95b9-9d0341c633e5\"},{\"id\":\"c919364b-bd6a-4bfb-878e-6f0854e6a374\",\"name\":\"Grams\",\"column\":\"b5974552-e316-4f3d-beee-35eabc65d366\"}],\"rows\":[\"6ee4ad8b-b6fd-4f06-9113-17c3477fa0d4\",\"1af9a8af-0525-4318-b507-83ed3ba8d07d\",\"077c48f3-1df6-44a8-84f5-61f2e31fbf20\"]},{\"id\":\"beb2c554-f4d5-4143-88be-a42289b66f99\",\"name\":\"FoodGroups\",\"sheet\":\"885472c7-7694-4a2e-bc8e-09a66c9324ae\",\"header\":\"8095cdd6-b767-4d08-a3c0-820d7de6a75a\",\"columns\":[{\"id\":\"23e07513-14fa-4720-a287-464c6884440a\",\"name\":\"Group\",\"column\":\"7502d6fd-fdb0-45d8-b34b-84c3262e0554\"},{\"id\":\"2b3ec10b-15af-43a6-8ae8-282a9e418373\",\"name\":\"Example\",\"column\":\"c3b242b4-04e2-48d8-818f-4110be4a4fc5\"}],\"rows\":[\"f5492426-9759-4f44-9050-75dc678d03bb\",\"2416ae83-73a1-4634-b179-fdf8a002e6d4\",\"5ec092bb-cef9-4b60-9908-b13c2cee87e5\"]}],\"names\":[],\"pickerSources\":{}}"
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
              - gridcell [ref=e519]
              - gridcell [ref=e520]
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
            - row [ref=e531]:
              - rowheader "15 Move row 15 Insert row after 15 Resize row 15" [ref=e532] [cursor=pointer]:
                - generic [ref=e533]: "15"
                - button "Move row 15"
                - button "Insert row after 15" [ref=e534]: +
                - button "Resize row 15" [ref=e535]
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
              - gridcell [ref=e546]
              - gridcell [ref=e547]
            - row [ref=e548]:
              - rowheader "16 Move row 16 Insert row after 16 Resize row 16" [ref=e549] [cursor=pointer]:
                - generic [ref=e550]: "16"
                - button "Move row 16"
                - button "Insert row after 16" [ref=e551]: +
                - button "Resize row 16" [ref=e552]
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
              - gridcell [ref=e564]
            - row [ref=e565]:
              - rowheader "17 Move row 17 Insert row after 17 Resize row 17" [ref=e566] [cursor=pointer]:
                - generic [ref=e567]: "17"
                - button "Move row 17"
                - button "Insert row after 17" [ref=e568]: +
                - button "Resize row 17" [ref=e569]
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
              - gridcell [ref=e581]
            - row [ref=e582]:
              - rowheader "18 Move row 18 Insert row after 18 Resize row 18" [ref=e583] [cursor=pointer]:
                - generic [ref=e584]: "18"
                - button "Move row 18"
                - button "Insert row after 18" [ref=e585]: +
                - button "Resize row 18" [ref=e586]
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
              - gridcell [ref=e598]
            - row [ref=e599]:
              - rowheader "19 Move row 19 Insert row after 19 Resize row 19" [ref=e600] [cursor=pointer]:
                - generic [ref=e601]: "19"
                - button "Move row 19"
                - button "Insert row after 19" [ref=e602]: +
                - button "Resize row 19" [ref=e603]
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
              - gridcell [ref=e615]
            - row [ref=e616]:
              - rowheader "20 Move row 20 Insert row after 20 Resize row 20" [ref=e617] [cursor=pointer]:
                - generic [ref=e618]: "20"
                - button "Move row 20"
                - button "Insert row after 20" [ref=e619]: +
                - button "Resize row 20" [ref=e620]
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
              - gridcell [ref=e632]
            - row [ref=e633]:
              - rowheader "21 Move row 21 Insert row after 21 Resize row 21" [ref=e634] [cursor=pointer]:
                - generic [ref=e635]: "21"
                - button "Move row 21"
                - button "Insert row after 21" [ref=e636]: +
                - button "Resize row 21" [ref=e637]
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
              - gridcell [ref=e649]
            - row [ref=e650]:
              - rowheader "22 Move row 22 Insert row after 22 Resize row 22" [ref=e651] [cursor=pointer]:
                - generic [ref=e652]: "22"
                - button "Move row 22"
                - button "Insert row after 22" [ref=e653]: +
                - button "Resize row 22" [ref=e654]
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
              - gridcell [ref=e666]
            - row [ref=e667]:
              - rowheader "23 Move row 23 Insert row after 23 Resize row 23" [ref=e668] [cursor=pointer]:
                - generic [ref=e669]: "23"
                - button "Move row 23"
                - button "Insert row after 23" [ref=e670]: +
                - button "Resize row 23" [ref=e671]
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
              - gridcell [ref=e683]
            - row [ref=e684]:
              - rowheader "24 Move row 24 Insert row after 24 Resize row 24" [ref=e685] [cursor=pointer]:
                - generic [ref=e686]: "24"
                - button "Move row 24"
                - button "Insert row after 24" [ref=e687]: +
                - button "Resize row 24" [ref=e688]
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
              - gridcell [ref=e700]
            - row [ref=e701]:
              - rowheader "25 Move row 25 Insert row after 25 Resize row 25" [ref=e702] [cursor=pointer]:
                - generic [ref=e703]: "25"
                - button "Move row 25"
                - button "Insert row after 25" [ref=e704]: +
                - button "Resize row 25" [ref=e705]
              - gridcell [ref=e706]
              - gridcell [ref=e707]
              - gridcell [ref=e708]
              - gridcell [ref=e709]
              - gridcell [ref=e710]
              - gridcell [ref=e711]
              - gridcell [ref=e712]
              - gridcell [ref=e713]
              - gridcell [ref=e714]
              - gridcell [ref=e715]
              - gridcell [ref=e716]
              - gridcell [ref=e717]
            - row [ref=e718]:
              - rowheader "26 Move row 26 Insert row after 26 Resize row 26" [ref=e719] [cursor=pointer]:
                - generic [ref=e720]: "26"
                - button "Move row 26"
                - button "Insert row after 26" [ref=e721]: +
                - button "Resize row 26" [ref=e722]
              - gridcell [ref=e723]
              - gridcell [ref=e724]
              - gridcell [ref=e725]
              - gridcell [ref=e726]
              - gridcell [ref=e727]
              - gridcell [ref=e728]
              - gridcell [ref=e729]
              - gridcell [ref=e730]
              - gridcell [ref=e731]
              - gridcell [ref=e732]
              - gridcell [ref=e733]
              - gridcell [ref=e734]
            - row [aria-hidden]:
              - gridcell
        - generic:
          - generic "Sticky table headers"
      - generic [ref=e735]:
        - generic [ref=e736]:
          - button "1 cells" [ref=e737] [cursor=pointer]
          - generic [ref=e738]: Sheet selection
        - generic [ref=e739]:
          - button "One page" [ref=e740] [cursor=pointer]
          - button "Jump to top" [ref=e745] [cursor=pointer]: Top
          - button "Bottom" [ref=e748] [cursor=pointer]
          - button "Previous rows" [disabled] [ref=e751]
          - spinbutton "Jump to row" [ref=e754]: "1"
          - generic [ref=e755]: / 80
          - button "Next rows" [ref=e756] [cursor=pointer]
    - contentinfo "Workbook sheets" [ref=e759]:
      - generic [ref=e760]:
        - button "Ingredients" [ref=e761] [cursor=pointer]
        - button "Meals" [ref=e762] [cursor=pointer]
        - button "Master" [ref=e763] [cursor=pointer]
        - button "Notebook" [ref=e764] [cursor=pointer]
        - button "Units" [ref=e765] [cursor=pointer]
        - button "Food groups" [ref=e766] [cursor=pointer]
        - button "Add sheet" [ref=e767] [cursor=pointer]
      - button "Sheet settings" [ref=e771] [cursor=pointer]
      - button "Open DD" [ref=e774] [cursor=pointer]
  - dialog "Action not completed" [ref=e778]:
    - generic [ref=e779]:
      - button "Back to hub" [ref=e780] [cursor=pointer]
      - heading "Action not completed" [active] [level=1] [ref=e783]
      - button "Return to app" [ref=e784] [cursor=pointer]
    - main [ref=e787]:
      - generic [ref=e788]:
        - text: PROPOSED EXPERIENCE
        - generic [ref=e789]: Synthetic demo
      - alert [ref=e790]: Synthetic preservation failure
      - paragraph [ref=e791]: No success receipt was recorded. No production data was accessed or changed.
    - button "Return and retry" [ref=e793] [cursor=pointer]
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
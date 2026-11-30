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

Expected: "{\"schema\":1,\"id\":\"52a37cde-30fd-4bfc-ab3e-41f1462eac1c\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"97082178-bfd9-4a98-b66a-4ee201bc338e\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"7a6443ed-d4be-4b08-b6a5-456286346d01\",\"label\":\"A\",\"width\":145},{\"id\":\"624ea57b-4119-4268-978a-44740c9a08a3\",\"label\":\"B\",\"width\":145},{\"id\":\"6144d952-36eb-48c0-9cc8-d81e0975046a\",\"label\":\"C\",\"width\":145},{\"id\":\"23169d0b-42a1-478c-ad8a-acb219d32325\",\"label\":\"D\",\"width\":145},{\"id\":\"5fad4f30-6682-485f-af1c-6a043e2f04c3\",\"label\":\"E\",\"width\":145},{\"id\":\"e8091d02-54c2-4a98-be95-7551e2e216bc\",\"label\":\"F\",\"width\":145},{\"id\":\"70d41e0e-1fa3-4826-acf8-e3c61882e068\",\"label\":\"G\",\"width\":145},{\"id\":\"606958d2-49a0-46bd-92b2-cb5d43b73ab0\",\"label\":\"H\",\"width\":145},{\"id\":\"cabbbeb2-3265-4135-bb23-b2f10184c49f\",\"label\":\"I\",\"width\":145},{\"id\":\"6fac8fd2-e8b8-4979-8823-419423866f12\",\"label\":\"J\",\"width\":145},{\"id\":\"58c414ef-d1fb-4d24-99c8-f0e23540dad6\",\"label\":\"K\",\"width\":145},{\"id\":\"b46d9a93-7e96-4033-818c-96de50492a02\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"dcc64688-978e-4e67-bcd8-396af4a37f05\"},{\"id\":\"d6880568-88e7-4240-a023-3ce5a3a4030c\"},{\"id\":\"30f57e14-3ccf-4677-bfaa-17d93727fab5\"},{\"id\":\"3749d51a-b86b-4235-abf5-1eddb92e2209\"},{\"id\":\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7\"},{\"id\":\"be39ed74-3f94-413e-ab6c-f32d477aac15\"},{\"id\":\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d\"},{\"id\":\"38df9c60-0ff3-49d2-8f5d-433887a69498\"},{\"id\":\"ccf63c9f-9773-461e-b173-e0bba17ac1f6\"},{\"id\":\"71c132cf-74f6-4510-9651-2322d7e615f6\"},{\"id\":\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a\"},{\"id\":\"14979610-57d2-4c0f-9eea-729068745efb\"},{\"id\":\"6563f050-c2bc-43e1-8276-3e4341fe4c3d\"},{\"id\":\"1e21122d-3d8d-4916-9f12-b450ddd79b4e\"},{\"id\":\"c20dc86f-9f14-413e-af91-9e089b2d69fc\"},{\"id\":\"a5540b06-ddb7-49c7-aa17-9d070ffcdfe2\"},{\"id\":\"ad2c23af-f9cc-4ee3-bc19-8fe5780a3d0f\"},{\"id\":\"cdc34abe-7304-49f0-a725-6b806b096362\"},{\"id\":\"427c8d24-0066-45d2-b24a-073904d038a8\"},{\"id\":\"20576f92-5627-4b3e-b31f-8d7671cdc00a\"},{\"id\":\"133c1b5e-e665-4de8-aaf3-bed4ebc3c0c9\"},{\"id\":\"8793e169-e48e-46ab-96dd-11e214039a8a\"},{\"id\":\"bd05c98a-da03-43d3-95f1-154e504507d2\"},{\"id\":\"825861da-e147-4ffe-963b-b608cfd8b08b\"},{\"id\":\"5042530e-a7a4-4499-9ce3-6674bb4051d6\"},{\"id\":\"af16f1ff-06df-4810-9c16-aadb848e1514\"},{\"id\":\"4ddf5e86-e0e2-4af0-af75-5273dd063477\"},{\"id\":\"00789e18-b5f2-41d9-a95b-a4e89a13f2d3\"},{\"id\":\"498ac24b-f018-45c1-ad46-635ddf43b42c\"},{\"id\":\"3ce27b34-aa33-446e-bf3b-cdadb434c1cc\"},{\"id\":\"03072b84-b466-4273-b7f1-7c05d189d333\"},{\"id\":\"77463d55-e9f6-4823-9265-b8d40d6200ad\"},{\"id\":\"4eebe177-63bb-468e-aa15-15825157fe9d\"},{\"id\":\"84b9c95b-cc71-4d9a-aa91-526e40e3f6b2\"},{\"id\":\"f50140e0-08c0-4c52-ac66-790e9dc1292c\"},{\"id\":\"126e01ce-c7bc-4047-8456-d8bfe7c0a2b7\"},{\"id\":\"9d3cb6cd-d420-4b5d-8a27-6e2f77586f25\"},{\"id\":\"58f5b461-45ed-4c6d-8e14-f75c4d92a764\"},{\"id\":\"351950e4-7bfa-4d16-a0f0-6a1da1bef37f\"},{\"id\":\"58183197-60ca-4c94-b2fa-f49385151f5f\"},{\"id\":\"303f31c0-fef0-49af-aa63-f1622f4770b6\"},{\"id\":\"98c4b4b5-2c6e-4e3e-9405-8882a28e9b73\"},{\"id\":\"af936709-0cad-418d-842d-92fbbfdf5b00\"},{\"id\":\"561cfe18-11cd-4b9a-83f0-40f9abab35c8\"},{\"id\":\"c6cc88d8-fe60-408a-bf2a-da6bcfe2d9e4\"},{\"id\":\"8213158d-49c5-4241-ae54-cdcad6ca5668\"},{\"id\":\"ea9d7b50-cbc9-473f-b9a0-95cfbdbeb9e9\"},{\"id\":\"1c8dd356-96cb-4e65-866f-2a2306fc9ee7\"},{\"id\":\"1cb2154c-39f9-41ff-865a-40b52b677ad7\"},{\"id\":\"4cb48879-3af0-4f3c-a2f6-9f77f5885588\"},{\"id\":\"48cb461d-4a90-4b1a-8da4-ecb6f46f41d3\"},{\"id\":\"c6a49e64-01d5-4c7f-b83a-fd9aef43ea5f\"},{\"id\":\"35fb460a-0244-432b-ba1b-acad63f30351\"},{\"id\":\"71577016-54a5-4620-8abb-1d4a197b52e3\"},{\"id\":\"004e1089-194f-44e9-b5d6-fa4304e2568e\"},{\"id\":\"dc33eb52-4e9d-4aa4-85fd-698a49e58757\"},{\"id\":\"97584b08-a5eb-4c70-924a-b4a460b02c4a\"},{\"id\":\"5e9afd0c-9c36-45d2-a0b1-d3f92e9b1bd8\"},{\"id\":\"22c4c42e-c216-40c1-b9e6-fc915b3a83de\"},{\"id\":\"b0af36e5-c3c9-4efd-9cc8-91241998173a\"},{\"id\":\"4163a06f-218c-47b8-afb4-0daf8b07bd73\"},{\"id\":\"d515bebc-e37b-44d8-8b4a-d65385d94093\"},{\"id\":\"26f8e569-375b-48eb-9df8-19189a738844\"},{\"id\":\"4c836969-1403-44f7-8d8f-530865eea2a3\"},{\"id\":\"f5a44de9-a2db-45d7-8ad5-8c38993f5065\"},{\"id\":\"4252b5d2-5649-4eb9-aa1a-2f08cc63f144\"},{\"id\":\"b5b87089-06be-4eb9-bdf7-0da250bd07d3\"},{\"id\":\"d011f9cb-5cda-4b33-a249-6fca40a03de7\"},{\"id\":\"5d7e1f60-cff1-4e73-a189-6ce6e9023692\"},{\"id\":\"67a35e0d-2907-4ff0-9ab8-de74ee9e8016\"},{\"id\":\"49948828-bc58-4ae1-b6cb-55231c623b0f\"},{\"id\":\"367326b9-b0ce-4d84-8a67-161fa88c9209\"},{\"id\":\"ebf9b2f8-ceca-4d09-9a93-018465b6bdeb\"},{\"id\":\"8c7409bb-92b9-44b1-b75d-03e215c40ae6\"},{\"id\":\"48b2a6cf-c687-42d2-a487-d5b8f143cd61\"},{\"id\":\"b5b794cd-e1d2-4fb2-949e-3d114153d1bb\"},{\"id\":\"f52590c5-b032-4a44-a060-638db855653e\"},{\"id\":\"a867aa33-1ed1-493c-b798-68c98f25e464\"},{\"id\":\"a08fb5d2-ff1f-468f-b819-fd21c3a5a2c0\"},{\"id\":\"9d9d007d-3620-494f-86fb-925b99013ecb\"}],\"cells\":{\"dcc64688-978e-4e67-bcd8-396af4a37f05:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Ingredient\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":\"Serving (g)\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":\"Calories (kcal)\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":\"Protein (g)\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"Conversion Unit\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"value\":\"Calories per g\"},\"d6880568-88e7-4240-a023-3ce5a3a4030c:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Rolled oats\"},\"d6880568-88e7-4240-a023-3ce5a3a4030c:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":40},\"d6880568-88e7-4240-a023-3ce5a3a4030c:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":150},\"d6880568-88e7-4240-a023-3ce5a3a4030c:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":5},\"d6880568-88e7-4240-a023-3ce5a3a4030c:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"cup\"},\"d6880568-88e7-4240-a023-3ce5a3a4030c:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Greek yogurt\"},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":170},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":100},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":17},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"tub\"},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"3749d51a-b86b-4235-abf5-1eddb92e2209:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Blueberries\"},\"3749d51a-b86b-4235-abf5-1eddb92e2209:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"3749d51a-b86b-4235-abf5-1eddb92e2209:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":57},\"3749d51a-b86b-4235-abf5-1eddb92e2209:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":0.7},\"3749d51a-b86b-4235-abf5-1eddb92e2209:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"3749d51a-b86b-4235-abf5-1eddb92e2209:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Red lentils\"},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":116},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":9},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"be39ed74-3f94-413e-ab6c-f32d477aac15:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Brown rice\"},\"be39ed74-3f94-413e-ab6c-f32d477aac15:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"be39ed74-3f94-413e-ab6c-f32d477aac15:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":123},\"be39ed74-3f94-413e-ab6c-f32d477aac15:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":2.7},\"be39ed74-3f94-413e-ab6c-f32d477aac15:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"be39ed74-3f94-413e-ab6c-f32d477aac15:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Chickpeas\"},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":164},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":8.9},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"38df9c60-0ff3-49d2-8f5d-433887a69498:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Baby spinach\"},\"38df9c60-0ff3-49d2-8f5d-433887a69498:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":30},\"38df9c60-0ff3-49d2-8f5d-433887a69498:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":7},\"38df9c60-0ff3-49d2-8f5d-433887a69498:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":0.9},\"38df9c60-0ff3-49d2-8f5d-433887a69498:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"cup\"},\"38df9c60-0ff3-49d2-8f5d-433887a69498:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Salmon\"},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":208},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":20},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"71c132cf-74f6-4510-9651-2322d7e615f6:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Avocado\"},\"71c132cf-74f6-4510-9651-2322d7e615f6:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"71c132cf-74f6-4510-9651-2322d7e615f6:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":160},\"71c132cf-74f6-4510-9651-2322d7e615f6:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":2},\"71c132cf-74f6-4510-9651-2322d7e615f6:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"71c132cf-74f6-4510-9651-2322d7e615f6:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Olive oil\"},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":14},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":119},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":0},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"tbsp\"},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"14979610-57d2-4c0f-9eea-729068745efb:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Egg\"},\"14979610-57d2-4c0f-9eea-729068745efb:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":50},\"14979610-57d2-4c0f-9eea-729068745efb:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":72},\"14979610-57d2-4c0f-9eea-729068745efb:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":6.3},\"14979610-57d2-4c0f-9eea-729068745efb:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"each\"},\"14979610-57d2-4c0f-9eea-729068745efb:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Tofu\"},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":144},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":17},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"9299649f-329e-4bf4-9632-fb96af3bd511\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"869a67fd-98d7-460d-b342-4b96e05c5528\",\"label\":\"A\",\"width\":145},{\"id\":\"36aae49b-0990-4569-b504-36a271a11795\",\"label\":\"B\",\"width\":145},{\"id\":\"41f38fab-8a82-423d-a3b1-e4f34910e431\",\"label\":\"C\",\"width\":145},{\"id\":\"5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\",\"label\":\"D\",\"width\":145},{\"id\":\"dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\",\"label\":\"E\",\"width\":145},{\"id\":\"bfe0f581-8d4e-4491-b96c-82c1a03d3f0f\",\"label\":\"F\",\"width\":145},{\"id\":\"314bcf44-452a-4a4f-b9e5-a7aa5550770e\",\"label\":\"G\",\"width\":145},{\"id\":\"4191503e-f641-4609-81b1-f4bee07b99c8\",\"label\":\"H\",\"width\":145},{\"id\":\"82384891-9c42-41b7-a0db-b69a9374dc54\",\"label\":\"I\",\"width\":145},{\"id\":\"728eafc4-1707-46da-a7ca-f814c665de27\",\"label\":\"J\",\"width\":145},{\"id\":\"6d1f53fe-4ba3-4d51-8923-0455772d7d3a\",\"label\":\"K\",\"width\":145},{\"id\":\"0932ec2b-2860-4658-81a7-60d94a05f0a9\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"8484982c-b040-4ea4-bb16-e797a560cdbe\"},{\"id\":\"14074b75-83ab-4125-90f3-0239906a99dc\"},{\"id\":\"997d198d-cc9a-45de-a7f2-9569c347887b\"},{\"id\":\"0af4bbb6-5664-4a3f-912b-514b914f80c1\"},{\"id\":\"26abc631-013d-420d-8786-4bd5127fa15d\"},{\"id\":\"9407f96a-f6ac-435a-aa6c-3b019960d35a\"},{\"id\":\"8a166fcd-5533-4a82-9081-28e373f90a0e\"},{\"id\":\"a9ae9c90-3871-4fa9-9eb3-e79a88795855\"},{\"id\":\"ee457745-ba6f-46b4-aff0-f7c06fe087ce\"},{\"id\":\"3713022f-eef9-45c9-98a9-d44f0e90cdce\"},{\"id\":\"c5d9feea-3a94-4f31-bba6-e1e7ad1190ad\"},{\"id\":\"e87dc5ba-c917-4acc-bae6-2b67135357e6\"},{\"id\":\"d76455c5-ecec-46e3-8999-a9b0e1a7ca39\"},{\"id\":\"06ca1538-a040-4431-8881-63d9438b3b3f\"},{\"id\":\"b42a4bcc-01dc-45e5-a4b5-5b75f5d59350\"},{\"id\":\"7f8a4c26-a447-40b5-a54c-61887313fb6d\"},{\"id\":\"819e3062-5cfe-4588-8013-e21c6b16731c\"},{\"id\":\"ecfe19b8-b96d-48f2-94a8-878672487f38\"},{\"id\":\"d1edfe59-43ea-4d84-bd7a-9bf48c63d983\"},{\"id\":\"3bf0ff01-4cfb-4b07-b328-79d4b40d0a3b\"},{\"id\":\"1c949659-99aa-4f0d-99d5-665009aaba32\"},{\"id\":\"84734951-a7ec-4e4d-b238-5c6336984ba8\"},{\"id\":\"06e8313f-0826-49bf-b6d2-0e28b9ce2fa1\"},{\"id\":\"b0d7b97b-2b14-44c9-a2de-d9301b46183f\"},{\"id\":\"35625fd1-de1e-4aa3-a3c7-9dfe21be007a\"},{\"id\":\"a1700a0b-6231-4a43-97b3-6448b4f17a78\"},{\"id\":\"689b6b6f-f791-41ba-a0fd-321882739cfb\"},{\"id\":\"d1b3e4f8-9bdc-4a18-ba7e-e56e12d90e21\"},{\"id\":\"40c91fe7-0adc-43fb-9786-c9665d1ed49a\"},{\"id\":\"27f838ee-362e-4975-9760-d37a8a68f2e7\"},{\"id\":\"4df8b23e-9ea2-4285-a45a-3d6e2afb5664\"},{\"id\":\"70448b35-f941-426e-8873-54ce148df15a\"},{\"id\":\"25aba012-937a-48ec-8d03-0fcddeeb0971\"},{\"id\":\"c6614f72-6865-4a75-8ff4-bcfcea915a85\"},{\"id\":\"6ac30cf3-dc8f-4943-8f5b-e5aab94e43e8\"},{\"id\":\"7cbae0ad-eefe-4b96-a446-d2a2326d08a7\"},{\"id\":\"4ad463f4-a658-4086-a23a-a62b5e18ddba\"},{\"id\":\"84f8b588-98af-4d60-925f-20bb3edc3d5f\"},{\"id\":\"0668e244-4eef-4705-9961-805f0c78e941\"},{\"id\":\"460c1647-ab32-4c24-a7aa-e15bafaa3bd1\"},{\"id\":\"d687309e-5576-4dc7-aed3-ac51a405ec66\"},{\"id\":\"2387440c-63d8-4637-b170-ca1d81ff3f1b\"},{\"id\":\"f77a22ca-e669-47ad-97f1-e706993a531c\"},{\"id\":\"8ec7b924-0b50-4ffe-aa14-b6accc75d45f\"},{\"id\":\"0d9fb9f6-7314-4926-96c6-74e58e475b34\"},{\"id\":\"ed9c8bce-c78f-43b6-b71a-30970d2de49b\"},{\"id\":\"6bac8237-beb1-4704-8604-21a6ef8de7fc\"},{\"id\":\"3f682148-8438-48d1-b4ca-642b5dafd92b\"},{\"id\":\"b684cbd1-3dba-4174-8c0f-66b03c6b4976\"},{\"id\":\"a4fa9ba6-2be6-47c2-80d3-8162c0ab570f\"},{\"id\":\"9a9d94a0-4329-4971-b8e8-cb0e955eae66\"},{\"id\":\"53c5d3f6-6885-4d55-aa3a-73f689cbe458\"},{\"id\":\"0138cf58-ed28-4d43-9039-3008c5caae4a\"},{\"id\":\"0aceff79-954e-46af-ba0d-a8159d45427b\"},{\"id\":\"a033d559-74f2-47d7-b32b-aa1d908b137c\"},{\"id\":\"69cba438-eb15-4c3b-9525-10daea020629\"},{\"id\":\"f969f0c6-4540-4fd6-8e78-e41e5cd828c7\"},{\"id\":\"a14dacb8-742b-41cf-aea4-de660db5f9fa\"},{\"id\":\"5f32764d-6efd-4e07-b412-f0c20d9ca221\"},{\"id\":\"a2144737-6c62-4f8f-b091-3959a54c9a4a\"},{\"id\":\"0c4d0ca9-2cf6-438f-8c60-18eddc27dc09\"},{\"id\":\"f4d5642f-bb80-4882-9d6b-d069cfaa8c1a\"},{\"id\":\"d719d08e-1cfb-4fc4-ae48-50637310e752\"},{\"id\":\"0ab55dad-d215-4d61-936e-7ad8241cf871\"},{\"id\":\"35bf71ce-b6e0-4883-8c77-66f1a37e194a\"},{\"id\":\"3658aefc-53a1-48c0-9fba-3c4638662354\"},{\"id\":\"97c98af5-7afc-44f4-96cd-53709225d2e3\"},{\"id\":\"b1a04305-b33e-498f-81b3-e2ddfd2d1e3e\"},{\"id\":\"54f2a8d3-0979-4693-bc65-e0b6833d4477\"},{\"id\":\"d12d0319-19d1-4419-816e-954ae20feaa3\"},{\"id\":\"5527ca57-5c9b-4825-b3d9-a8c0226ec2bd\"},{\"id\":\"a62d9868-5519-4b74-b7e5-ad775fc96260\"},{\"id\":\"0148b3e0-9eac-4e41-b646-229120eb5039\"},{\"id\":\"c07bba06-3fef-4fe6-be8e-3db02ef18b28\"},{\"id\":\"5001083f-d479-46ce-b16f-7e38887d905a\"},{\"id\":\"de355e0f-9daa-474f-8d1e-224a77a994df\"},{\"id\":\"9b138069-efda-43c6-9af5-af28ed94f4c4\"},{\"id\":\"afe0ac6a-19ee-4856-954a-a131d106297f\"},{\"id\":\"9a66c797-c10c-41bd-9de6-2c28f75c21f3\"},{\"id\":\"5ed6a74d-5fe7-4cb0-ad44-18a8b24fc3d2\"},{\"id\":\"cb1969bf-c076-43bb-ab1d-ebd4d7bdef2d\"},{\"id\":\"80b0ce8c-a055-4400-8df1-095fc93ecb08\"},{\"id\":\"db8da794-0a82-4205-9bc9-3b0a5e63242a\"},{\"id\":\"bbdafd0d-fb04-43b7-a21f-e06133008cb5\"},{\"id\":\"34deb4cc-36ac-4d87-b644-f3ef99f3b2ea\"},{\"id\":\"68d09b4e-440c-4419-9d44-db8198a478be\"},{\"id\":\"9ce9c81c-9387-454f-9c3d-c344abdcc32e\"},{\"id\":\"22af9c82-8a4b-4617-947d-646420f2f259\"},{\"id\":\"8cbb41e3-7583-4f08-be82-725eee13fedf\"},{\"id\":\"7166a90b-9bf9-4cee-b306-d7731865e1f3\"},{\"id\":\"8753b39e-6399-49aa-8d6a-4f028384e735\"},{\"id\":\"a95a0376-9362-4f6e-8858-c7dceb765de1\"},{\"id\":\"1119357e-5f5b-44ee-b745-9832996df102\"},{\"id\":\"86775a6f-45bb-437c-a6cb-dd294e854819\"},{\"id\":\"384d2c67-a7dc-45fb-a22e-bcfec0ad9001\"},{\"id\":\"51861a4d-74fe-42e5-a5a5-f50246f925fe\"},{\"id\":\"a49fc23f-cdc2-4337-a248-ae8426ee40b6\"},{\"id\":\"0bd76b0c-1d85-4622-b7e5-333ed75f6c2d\"},{\"id\":\"3ade1954-98be-4353-8888-74a03b17a3ec\"},{\"id\":\"43a3917f-7e8b-4b98-a3e7-498105749b48\"}],\"cells\":{\"8484982c-b040-4ea4-bb16-e797a560cdbe:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Meal\"},\"8484982c-b040-4ea4-bb16-e797a560cdbe:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Ingredient\"},\"8484982c-b040-4ea4-bb16-e797a560cdbe:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":\"Amount (g)\"},\"8484982c-b040-4ea4-bb16-e797a560cdbe:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":\"Calories\"},\"8484982c-b040-4ea4-bb16-e797a560cdbe:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Notes\"},\"14074b75-83ab-4125-90f3-0239906a99dc:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Blueberry breakfast\"},\"14074b75-83ab-4125-90f3-0239906a99dc:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Rolled oats\"},\"14074b75-83ab-4125-90f3-0239906a99dc:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":60},\"14074b75-83ab-4125-90f3-0239906a99dc:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":225},\"14074b75-83ab-4125-90f3-0239906a99dc:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Photo: breakfast-demo.png\"},\"997d198d-cc9a-45de-a7f2-9569c347887b:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Blueberry breakfast\"},\"997d198d-cc9a-45de-a7f2-9569c347887b:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Greek yogurt\"},\"997d198d-cc9a-45de-a7f2-9569c347887b:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":170},\"997d198d-cc9a-45de-a7f2-9569c347887b:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":100},\"997d198d-cc9a-45de-a7f2-9569c347887b:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"High-protein breakfast\"},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Blueberry breakfast\"},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Blueberries\"},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":80},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":46},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Fresh fruit\"},\"26abc631-013d-420d-8786-4bd5127fa15d:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Lentil bowl\"},\"26abc631-013d-420d-8786-4bd5127fa15d:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Red lentils\"},\"26abc631-013d-420d-8786-4bd5127fa15d:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":180},\"26abc631-013d-420d-8786-4bd5127fa15d:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":209},\"26abc631-013d-420d-8786-4bd5127fa15d:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Batch cooked\"},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Lentil bowl\"},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Baby spinach\"},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":30},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":7},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Add after cooking\"},\"8a166fcd-5533-4a82-9081-28e373f90a0e:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Salmon rice bowl\"},\"8a166fcd-5533-4a82-9081-28e373f90a0e:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Salmon\"},\"8a166fcd-5533-4a82-9081-28e373f90a0e:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":150},\"8a166fcd-5533-4a82-9081-28e373f90a0e:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":312},\"8a166fcd-5533-4a82-9081-28e373f90a0e:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"1effff91-fcf0-4546-9577-e0deb2cfd100\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\",\"label\":\"A\",\"width\":145},{\"id\":\"e73656be-5be7-4280-b09e-c3f98bc6cde5\",\"label\":\"B\",\"width\":145},{\"id\":\"a513da15-f521-4e3e-a90e-4ad44f28b391\",\"label\":\"C\",\"width\":145},{\"id\":\"e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\",\"label\":\"D\",\"width\":145},{\"id\":\"b2e30624-07ba-4858-9563-a4944243556a\",\"label\":\"E\",\"width\":145},{\"id\":\"1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\",\"label\":\"F\",\"width\":145},{\"id\":\"e79dffae-d94c-455e-a384-d921df6f503b\",\"label\":\"G\",\"width\":145},{\"id\":\"c039a489-bd49-44b8-88f2-a0d6ee5e0380\",\"label\":\"H\",\"width\":145},{\"id\":\"a837505e-f0e2-4e5a-b200-b0c1eaee707d\",\"label\":\"I\",\"width\":145},{\"id\":\"28cfd73b-a212-4269-84a3-8cbbc63eda5c\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"6d2950e4-1472-4498-af54-573d6377adcd\"},{\"id\":\"5ca3843c-48a4-4606-9801-4700de9b7dde\"},{\"id\":\"5d3c89d1-519e-4d49-9178-ed0422831b60\"},{\"id\":\"b4d04ed0-6990-4cad-b747-109290849190\"},{\"id\":\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07\"},{\"id\":\"15a99d1e-13b6-4fdb-a255-bed00e1d9ba2\"},{\"id\":\"3e80e776-89b4-4b8a-b0b4-e75d47594ed4\"},{\"id\":\"a04d7d1e-47d7-4093-88ea-ab7fbe6260e1\"},{\"id\":\"c7030c04-1cc2-49a6-bafe-77776bb94bc9\"},{\"id\":\"93bd358d-bae6-4c46-8614-19b1e4214ace\"},{\"id\":\"38d38d39-9385-404d-b5a1-d5c5cf92c452\"},{\"id\":\"5ad0dd0d-74ff-4d3c-8830-640d75c930de\"},{\"id\":\"f1f31e74-51b0-491f-9bc5-a5e353bd7231\"},{\"id\":\"5aab66e6-b2f6-4116-9166-8a7fad08952f\"},{\"id\":\"dcf9df0f-f535-4c66-8d1f-6061ea1e76a1\"},{\"id\":\"edd7f6ab-0351-4160-a24e-f3e31530b083\"},{\"id\":\"06f7de72-2c98-436d-bfd2-5442dcf3d933\"},{\"id\":\"54b356d2-3c07-49d6-ac28-a0366de55fdb\"},{\"id\":\"1d54e42e-8ae1-434e-b5de-e41af3424249\"},{\"id\":\"47a037d1-4703-4074-b122-4bb77d3d3e28\"},{\"id\":\"12257259-a85a-4dd9-bab4-40252ba0f842\"},{\"id\":\"0137f049-ad9d-482d-a2cc-a794438a1886\"},{\"id\":\"7b74d3a0-77d4-407f-92ef-24d4c438cf9c\"},{\"id\":\"e1d9d24d-6dab-4e88-8f72-90dac36a322a\"},{\"id\":\"852d0479-f1d2-45fa-9099-c88610c3764b\"},{\"id\":\"0d44b08b-ef37-49f1-ba50-3194794bd64c\"},{\"id\":\"27b89f0a-e425-4611-aa90-c8fca54d6b35\"},{\"id\":\"a4db5d7a-fb6d-4c2d-8b1c-1f7983df73c9\"},{\"id\":\"6fdd7a77-45a5-43bb-8ba7-8f0f39eab18d\"},{\"id\":\"83445310-dfeb-4747-a78d-b656c91ef0fa\"},{\"id\":\"059d4fdb-62b3-4ad9-950f-abf6e0445aa1\"},{\"id\":\"0e196680-161c-42fa-b285-858ebe36dc4c\"},{\"id\":\"4c1413c0-897c-426a-a8d6-371772bcc63b\"},{\"id\":\"d309569c-11b6-41cc-81ad-a8c88a672557\"},{\"id\":\"bd353919-552d-455c-91bb-d3896d01e8b4\"},{\"id\":\"736e8153-91d9-4737-aad0-fc114d0bc6b4\"},{\"id\":\"dae2a0d0-7a66-4b1f-bdf3-b1ab0f6b7a9f\"},{\"id\":\"79d8f29d-0eff-4786-9ba6-e0a70972e5a0\"},{\"id\":\"6087148c-c2e6-43f9-8759-96a87df6b153\"},{\"id\":\"442ca90f-06d6-426d-b8e1-1ee66ffd42c5\"},{\"id\":\"4e57df4a-3029-4d1a-9204-e8081ebc177f\"},{\"id\":\"c1170540-e04a-423a-8b5a-f94b6509089c\"},{\"id\":\"7469fa56-a025-4c2e-9bf1-21478f206915\"},{\"id\":\"1a79a6c2-e97b-4481-867d-2b616cd76b5b\"},{\"id\":\"f5d48fe8-27a1-433e-9f36-c681a1a12769\"},{\"id\":\"2966f762-ebe0-4156-949a-40c886660559\"},{\"id\":\"1304b8ff-f071-456f-8b89-3d5bfd8a92d5\"},{\"id\":\"3d7208f9-b9d3-47c2-8b8b-17965434dfd6\"},{\"id\":\"5dbd3193-12dd-45e0-9d8f-46d2af6a6c20\"},{\"id\":\"0c6aa961-3c5c-43c8-be58-2e775b7f0da6\"},{\"id\":\"a7a49bb7-8906-46cb-b325-be8ed66f8da2\"},{\"id\":\"b3ba3611-67dc-4112-81ed-4c5d273ebaa8\"},{\"id\":\"a85994c3-66c7-43ee-a872-1f6ecdd860ac\"},{\"id\":\"d8f357f2-38c2-4436-88bd-7efca2db4fc3\"},{\"id\":\"bed30f1a-5a41-45d7-811a-57d9818c3241\"},{\"id\":\"d6936663-85c4-488a-849c-55ea8f49ef65\"},{\"id\":\"b59b9183-871f-4e77-b66b-63f8d2684a1f\"},{\"id\":\"7332b9c7-e957-4454-8163-b664f9eb5f0b\"},{\"id\":\"bfdf1ade-6183-4c8f-b807-c84a52f0a0a2\"},{\"id\":\"33558930-d4e1-4b87-9dfe-7fdc2a73ac6c\"},{\"id\":\"d38e1f6f-d24b-4b60-86b0-b8032fb4694e\"},{\"id\":\"a9fe1559-ce7f-4b3f-8923-c4d202c60434\"},{\"id\":\"9625e23d-7ebf-45f7-89ff-6ca6127a37f4\"},{\"id\":\"b528325e-7953-424d-82c7-8b22a53a1d7a\"},{\"id\":\"9ba337e2-28e8-4d2d-a34c-ae779d13cb0e\"},{\"id\":\"33b4d56a-ec81-4f12-a7c4-7e018009c36b\"},{\"id\":\"38e5f486-8632-4660-99c1-57ee0ecc8b18\"},{\"id\":\"03ced4ff-5c9f-4d5b-ba07-6cfd317d7b35\"},{\"id\":\"91e12074-6fa1-4028-a4d9-945dda6e0eeb\"},{\"id\":\"6edcd57b-a1d2-48a9-9f00-812de163f230\"},{\"id\":\"455e2646-039a-4323-b5b4-e715d8b11e51\"},{\"id\":\"0fe7300e-27df-4a80-800f-231ceba09dea\"},{\"id\":\"57de3bcd-26fc-4654-a582-a37c65c73f5f\"},{\"id\":\"51d2f495-5ea8-4602-a666-d87731bd656a\"},{\"id\":\"f2a7416c-6b5f-4849-85f6-e26467e33952\"},{\"id\":\"d974649e-6510-4fbe-98a2-27101fd7c915\"},{\"id\":\"b32c74e9-e286-4e72-9e88-5da40401403e\"},{\"id\":\"e25c7a8c-e3d6-448c-8902-ad862a836e78\"},{\"id\":\"36076237-98c8-42a8-9e2b-e361c6bba535\"},{\"id\":\"3e063e11-9263-4585-9aa7-d981a29d3d5e\"}],\"cells\":{\"6d2950e4-1472-4498-af54-573d6377adcd:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"Date\"},\"6d2950e4-1472-4498-af54-573d6377adcd:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Food\"},\"6d2950e4-1472-4498-af54-573d6377adcd:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":\"Amount (g)\"},\"6d2950e4-1472-4498-af54-573d6377adcd:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":\"Calories\"},\"6d2950e4-1472-4498-af54-573d6377adcd:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":\"Protein (g)\"},\"6d2950e4-1472-4498-af54-573d6377adcd:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Notes\"},\"5ca3843c-48a4-4606-9801-4700de9b7dde:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"2026-11-28\"},\"5ca3843c-48a4-4606-9801-4700de9b7dde:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Blueberry breakfast\"},\"5ca3843c-48a4-4606-9801-4700de9b7dde:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":310},\"5ca3843c-48a4-4606-9801-4700de9b7dde:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":371},\"5ca3843c-48a4-4606-9801-4700de9b7dde:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":23},\"5ca3843c-48a4-4606-9801-4700de9b7dde:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Breakfast\"},\"5d3c89d1-519e-4d49-9178-ed0422831b60:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"2026-11-28\"},\"5d3c89d1-519e-4d49-9178-ed0422831b60:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Lentil bowl\"},\"5d3c89d1-519e-4d49-9178-ed0422831b60:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":210},\"5d3c89d1-519e-4d49-9178-ed0422831b60:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":216},\"5d3c89d1-519e-4d49-9178-ed0422831b60:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":17},\"5d3c89d1-519e-4d49-9178-ed0422831b60:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Lunch\"},\"b4d04ed0-6990-4cad-b747-109290849190:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"2026-11-27\"},\"b4d04ed0-6990-4cad-b747-109290849190:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Salmon rice bowl\"},\"b4d04ed0-6990-4cad-b747-109290849190:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":350},\"b4d04ed0-6990-4cad-b747-109290849190:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":558},\"b4d04ed0-6990-4cad-b747-109290849190:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":35},\"b4d04ed0-6990-4cad-b747-109290849190:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Dinner\"},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"2026-11-27\"},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Greek yogurt\"},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":170},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":100},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":17},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"93b7adef-466f-46d3-8d40-055bad1b04f5\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"85e8fb43-507a-4ba0-895f-b348dd2b7b05\",\"label\":\"A\",\"width\":145},{\"id\":\"2969c451-fc86-4848-8c42-220d118b9b41\",\"label\":\"B\",\"width\":145},{\"id\":\"b91fbadd-6244-407b-a663-c92dc5b89c6e\",\"label\":\"C\",\"width\":145},{\"id\":\"fab725d7-8202-4159-8e73-65e0bc3c840d\",\"label\":\"D\",\"width\":145},{\"id\":\"a5501743-f765-4dc5-920f-d72ddde42d3f\",\"label\":\"E\",\"width\":145},{\"id\":\"6eee7273-c661-483b-a460-b0d5578cce8d\",\"label\":\"F\",\"width\":145},{\"id\":\"7718eec5-407b-486f-9490-990b48946907\",\"label\":\"G\",\"width\":145},{\"id\":\"3a6bcb7a-0a36-4136-abf0-ab57d21f0212\",\"label\":\"H\",\"width\":145},{\"id\":\"f8120963-14d8-403f-96e1-cff4bf317333\",\"label\":\"I\",\"width\":145},{\"id\":\"6cac0689-f5e6-4342-a5c9-897e8aaa887e\",\"label\":\"J\",\"width\":145},{\"id\":\"c51afb12-08f7-4f05-8be8-1c1c3048a1a0\",\"label\":\"K\",\"width\":145},{\"id\":\"63b1a437-f157-499e-b845-d074041388df\",\"label\":\"L\",\"width\":145},{\"id\":\"b2ec0dc3-689d-44cc-8145-5664f5d18f73\",\"label\":\"M\",\"width\":145},{\"id\":\"9608b57a-ebaa-4b9f-afc8-9eb5e471d83b\",\"label\":\"N\",\"width\":145},{\"id\":\"80d84e70-d5a5-4ddc-a19c-f33406e16259\",\"label\":\"O\",\"width\":145},{\"id\":\"c8ae7c4a-8b26-46b2-ab28-b2951c8e5037\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"b0e1fb58-0cd6-4609-965c-99a287df6012\"},{\"id\":\"953cfbfb-f539-48da-a7f4-1d1dc204970c\"},{\"id\":\"26d5d478-1129-4f66-992f-957bc6538834\"},{\"id\":\"ff9bceb8-ee72-47fa-99d7-7379ccb0d67e\"},{\"id\":\"4bbbcb85-9799-4c01-a192-1c74b116c159\"},{\"id\":\"d48c0f6c-868d-4e55-ac09-cd3d5d388205\"},{\"id\":\"7a51ba9a-c416-415a-bee0-1eb4f27ea468\"},{\"id\":\"9ba60f94-d508-4be7-80ac-271ea687c7db\"},{\"id\":\"108de07d-2883-4ec9-b5f9-8bdc1ff93372\"},{\"id\":\"19aa8e2f-e9ea-4fdf-9a79-120a08eedad8\"},{\"id\":\"26ddb822-d5c4-415f-a664-9d0e7af49b85\"},{\"id\":\"6b9eebc3-3519-4752-acba-2a57be878354\"},{\"id\":\"7d04abb1-ec53-4fe9-84aa-c603d253b453\"},{\"id\":\"f828bc6b-44b0-4eb8-9c5b-26306a348ce2\"},{\"id\":\"634ebda2-f59c-4fa7-bc75-f4c783020bca\"},{\"id\":\"1f40208c-4440-4773-aaed-71e81d9c78d1\"},{\"id\":\"98f2d33f-12ff-4d6f-8b7d-26c5017e038f\"},{\"id\":\"c0a4e4a4-a5af-4138-97ea-94952f8d91b8\"},{\"id\":\"8b60c53e-938b-49ad-96f6-d238a31e7060\"},{\"id\":\"e7bdda95-2601-413f-961f-dcf6053cd2f1\"},{\"id\":\"6206cd24-a9d2-4d8a-b666-dc1dbb1838cc\"},{\"id\":\"6097ca79-bf29-4196-acef-ceb9be591de4\"},{\"id\":\"d93f7b66-35da-4804-95c9-0f7b8a4e3ec8\"},{\"id\":\"f343a28b-d611-47e1-a107-bb0a4d0f4ee6\"},{\"id\":\"88991173-c977-4bd0-976a-4eb444e423ca\"},{\"id\":\"45bf22cf-31bb-4b3d-8ad5-1ca2aae6811e\"},{\"id\":\"81444346-5c93-4924-8a7d-8469a1bac3ae\"},{\"id\":\"5fbb32ac-ecd8-4b94-b544-c2d4b21a9ae1\"},{\"id\":\"54df8917-62d6-4299-8a7e-0f44b45a7904\"},{\"id\":\"0cbc65b2-8285-44b5-af7e-e0de7bc6ad54\"},{\"id\":\"f0b6e1d2-3887-4d49-8819-4e22c58a87c3\"},{\"id\":\"c285b91a-a912-46ae-b159-a1078fa66271\"},{\"id\":\"7bd8a685-3b5a-40c3-8193-02a914d3033b\"},{\"id\":\"4dd00d2e-0da2-4ff7-8b87-dd5d7203f4f6\"},{\"id\":\"e3aebd8f-2c4f-4bfa-8a19-8eb886e80ef3\"},{\"id\":\"48b10e97-284d-4c80-ae0b-78862218c32f\"},{\"id\":\"a321abab-743e-441e-936c-634578096eaa\"},{\"id\":\"0793fa96-cc59-4974-b937-0e97fbb0ba4f\"},{\"id\":\"5b0dfc1b-82b2-4640-8323-18c933b2fe42\"},{\"id\":\"03f027c0-2227-4568-8eaa-231c1cba9f04\"},{\"id\":\"b66d6594-80c6-4aeb-8694-9032d9b98a2c\"},{\"id\":\"8ccb8ca7-8e87-422b-a2b3-24c1d87610ca\"},{\"id\":\"268b695a-dc56-4f06-9b86-36f8e5cf96fc\"},{\"id\":\"08a2e275-3ffb-46d0-bba7-26ca5f664bd4\"},{\"id\":\"bf8681ee-684f-4723-9036-07f61ddd747d\"},{\"id\":\"22549f01-da35-46cc-97df-19bed3339948\"},{\"id\":\"c33c1a76-f71d-4b6f-8ef3-b3a790027ab6\"},{\"id\":\"46714569-6b7d-4599-a377-a12784281868\"},{\"id\":\"8188319f-068e-4623-9997-7f50aeaa344d\"},{\"id\":\"9b08c575-d358-41a3-9a0e-81064bf8c2bd\"},{\"id\":\"0e1c3633-b169-40dc-8f9a-01024f4cb395\"},{\"id\":\"f2b27ebc-e710-4b69-adb3-2b300ac72107\"},{\"id\":\"30f2e60d-da94-42bf-aa39-37354e46a2b3\"},{\"id\":\"8591ac27-9ea1-4cc7-9f3f-80117355dd25\"},{\"id\":\"0ec35eb2-091c-4882-824d-bb092ac57d9f\"},{\"id\":\"2fd86f44-399b-434a-b282-f58b3e696a7e\"},{\"id\":\"6a80a512-63d8-46de-bbb5-ea2d4da3dfa9\"},{\"id\":\"14a5cd1b-001a-4630-ae28-01f1fdcbd913\"},{\"id\":\"79041e82-956a-4184-b66e-9f2f439abd69\"},{\"id\":\"b2f42dda-6748-41bd-842f-9179c9d12fd9\"},{\"id\":\"1faec1c2-8756-4929-be2e-15c2ccd8e697\"},{\"id\":\"1ceecb38-1681-4322-ba99-fadcb25a17ab\"},{\"id\":\"e5a4cb33-2375-43d2-9a2b-3cde1674095b\"},{\"id\":\"5a02158d-e900-4bb3-ba35-726df37f62e4\"},{\"id\":\"669826b7-e6a5-47c2-9ad8-b3eef9774221\"},{\"id\":\"ed0a1c8c-ba44-431e-8750-2c2b7b1a94e2\"},{\"id\":\"aa2f6b40-9bd9-46fc-96df-d429c4bd3191\"},{\"id\":\"546bedca-9f24-40d9-a085-96871d52c2a2\"},{\"id\":\"fba4bee0-00ef-4a07-b3da-651a937f1079\"},{\"id\":\"75b53c7c-80a1-4460-a44d-d7b5021e2573\"},{\"id\":\"6664e3dc-3397-4b71-a972-8d4411c6f81c\"},{\"id\":\"79fc6677-b47e-4a14-a7ad-916d4bba5111\"},{\"id\":\"f911bf86-bad9-4971-b6ce-bf4e43f904c8\"},{\"id\":\"34fe02d1-3b5f-4fb4-b6fb-1cc536a63ce4\"},{\"id\":\"63213795-f7be-43ec-a46a-1e2b3bfa8b24\"},{\"id\":\"e7b9c244-38d9-4cdf-9dfd-0763a8d381e0\"},{\"id\":\"5bd480ce-c829-474f-90e7-d715f2a86cd0\"},{\"id\":\"3989e824-6880-44ad-a4f5-2b41ba873a52\"},{\"id\":\"b52fdcad-3edc-4bc6-b852-5a9f481c18ad\"},{\"id\":\"7ad89e21-51a0-4e23-9f1a-79afc4895ddb\"},{\"id\":\"05d9cd55-de5f-4614-a276-53cce8dc0bc7\"},{\"id\":\"62c5d876-03e4-4e57-9bad-84ba08fa041f\"},{\"id\":\"48adb17d-508d-45c4-9568-85c1dc0c74b6\"},{\"id\":\"d67fe7a5-3d65-43e1-b55d-649f3f36fd02\"},{\"id\":\"2fdc7701-15f2-479b-9c75-21923ed49cc9\"},{\"id\":\"83ef7331-8ddf-4717-9a73-6f3365015037\"},{\"id\":\"b110dc18-bfd1-4d0a-800c-cdb53e49f78e\"},{\"id\":\"a173b1e2-d551-41d5-8fc5-b6a10ec8e10c\"},{\"id\":\"3a8acf66-9209-403a-ac2a-16ca1cfc583b\"},{\"id\":\"b684ff46-df7c-47e0-922c-5081c5fd1b67\"},{\"id\":\"aab29d55-b41c-4a93-bd25-c988fb1d9ef8\"},{\"id\":\"49c6361f-939f-48cd-9df8-4004a26e08bc\"},{\"id\":\"2004460a-2d68-4e96-ad5c-aecab16454f2\"},{\"id\":\"74187f92-8e76-438a-b8c4-743b96d6f18c\"},{\"id\":\"ef53d77a-d750-4e91-a1bd-6abfcb0c5cd9\"},{\"id\":\"6d8b65a6-5ff7-4015-bf1d-c3c3256f8484\"},{\"id\":\"b53f8397-51ad-43dc-8237-405171f0554c\"},{\"id\":\"baf83bce-1aa6-4504-bee8-63aa9900a0cb\"},{\"id\":\"2f03e1f6-33ed-4689-82cb-75db0ea4ed97\"},{\"id\":\"5adf0f10-c66f-47fb-b57e-4417d8c7c386\"}],\"cells\":{\"b0e1fb58-0cd6-4609-965c-99a287df6012:85e8fb43-507a-4ba0-895f-b348dd2b7b05\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"26d5d478-1129-4f66-992f-957bc6538834:85e8fb43-507a-4ba0-895f-b348dd2b7b05\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"4bbbcb85-9799-4c01-a192-1c74b116c159:85e8fb43-507a-4ba0-895f-b348dd2b7b05\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"81f6158c-ca35-4dc3-98f5-572eb791e5ed\",\"columns\":[\"53af622a-5644-4e9e-ae90-c00428326ac3\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"58deb726-feb9-4d1d-92d1-9de90ae2f7e8\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"6bbd06e0-838e-4dbd-a804-449322c9ba0d\",\"label\":\"A\",\"width\":145},{\"id\":\"000bd87e-7945-4e82-a67f-819445e30415\",\"label\":\"B\",\"width\":145},{\"id\":\"5756306c-5691-4d86-92b3-f9e186c6251a\",\"label\":\"C\",\"width\":145},{\"id\":\"c0e32fd6-01a7-4c32-bc63-4798f9b4185b\",\"label\":\"D\",\"width\":145},{\"id\":\"79282b61-d552-4ae8-a23b-5d04e72020e2\",\"label\":\"E\",\"width\":145},{\"id\":\"740b6091-5642-4187-bc21-dc97de1b839f\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"f4735dbf-5629-411c-9de7-32725f082541\"},{\"id\":\"85a2f20a-7bae-4c69-812e-e9e2ceb2347f\"},{\"id\":\"105ec807-74cb-49fc-8467-01eb3febe4c1\"},{\"id\":\"14546d85-83be-4a39-a3c7-9668d5633c93\"},{\"id\":\"01376bb1-d4cd-42fe-932f-2a1d0cdd2ac8\"},{\"id\":\"50d0e0ac-676b-4890-8954-f960fe7f851c\"},{\"id\":\"89728b57-6209-42de-8260-24ab0c5ec961\"},{\"id\":\"522f285c-e5dd-4471-89a7-ab4049ed0c5d\"},{\"id\":\"865ca488-a11a-45bd-a59a-6929b6e8c442\"},{\"id\":\"c8f8c521-2fb9-442d-bbed-47a386be1fa5\"},{\"id\":\"b4879b07-6ffa-49ac-a1f8-838bf02ce231\"},{\"id\":\"8574406f-81a7-4b67-93b8-0782ee5a0338\"},{\"id\":\"feb8aa91-f27c-44bb-b036-996eb8acacee\"},{\"id\":\"a7ec680f-1a14-48c4-b439-a990372d4c6f\"},{\"id\":\"667503f7-43b7-4a27-845e-1fb82c0580b4\"},{\"id\":\"73585a48-ae35-4b22-b071-a34b83a6fca0\"},{\"id\":\"75395b30-dc29-4578-be55-0215a3e32aea\"},{\"id\":\"655fe2f5-3916-4687-83b6-3160d1812217\"},{\"id\":\"69a41c0b-0154-40ad-8603-3a8c3bc3252c\"},{\"id\":\"b7360418-cc0d-4290-804c-2bee6c9aca9c\"}],\"cells\":{\"f4735dbf-5629-411c-9de7-32725f082541:6bbd06e0-838e-4dbd-a804-449322c9ba0d\":{\"value\":\"Unit\"},\"f4735dbf-5629-411c-9de7-32725f082541:000bd87e-7945-4e82-a67f-819445e30415\":{\"value\":\"Grams\"},\"85a2f20a-7bae-4c69-812e-e9e2ceb2347f:6bbd06e0-838e-4dbd-a804-449322c9ba0d\":{\"value\":\"g\"},\"85a2f20a-7bae-4c69-812e-e9e2ceb2347f:000bd87e-7945-4e82-a67f-819445e30415\":{\"value\":1},\"105ec807-74cb-49fc-8467-01eb3febe4c1:6bbd06e0-838e-4dbd-a804-449322c9ba0d\":{\"value\":\"tbsp\"},\"105ec807-74cb-49fc-8467-01eb3febe4c1:000bd87e-7945-4e82-a67f-819445e30415\":{\"value\":14},\"14546d85-83be-4a39-a3c7-9668d5633c93:6bbd06e0-838e-4dbd-a804-449322c9ba0d\":{\"value\":\"cup\"},\"14546d85-83be-4a39-a3c7-9668d5633c93:000bd87e-7945-4e82-a67f-819445e30415\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"3a2397b0-7061-4380-81fe-c3334fae2dab\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"6364288e-e686-480e-bf85-7c87bc68e7b2\",\"label\":\"A\",\"width\":145},{\"id\":\"d441e9ef-181d-4cea-a542-346bdbd467af\",\"label\":\"B\",\"width\":145},{\"id\":\"9e6c026b-ae67-403b-8875-5e72c7603282\",\"label\":\"C\",\"width\":145},{\"id\":\"50b00a96-882f-4ffb-8f25-0991f6526c51\",\"label\":\"D\",\"width\":145},{\"id\":\"2355a6be-bfc7-42af-8941-8c12093f1331\",\"label\":\"E\",\"width\":145},{\"id\":\"e140d33f-d3f5-41aa-aecc-5c9014c3e955\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"06c0d6af-4724-4e7f-a033-ca6385d28f1b\"},{\"id\":\"a73c69b6-e790-48f9-900a-ee0a9bb4fe1e\"},{\"id\":\"0d12a624-2838-45a5-a1ea-a68d1acb707d\"},{\"id\":\"0d823a59-3db4-41be-87f4-5adf4341b7d2\"},{\"id\":\"48739f4b-c34b-48b7-ae80-8c69c9c98d76\"},{\"id\":\"882ca9a6-ab5b-4327-add5-2282646b6381\"},{\"id\":\"8e5c40d8-76fd-4a14-9f4e-a9e91caaeae0\"},{\"id\":\"84f9d0e4-fd75-4b44-b442-ad77a9ffb6c1\"},{\"id\":\"a2392f50-f9dd-4c95-aa03-7549187b1b13\"},{\"id\":\"53604168-c59e-42d8-9b27-4be3e57dc5dd\"},{\"id\":\"e9921762-86a6-4b1f-8291-3d7f6893c7e5\"},{\"id\":\"ce5f4b04-73ed-40cb-b89d-924e564fef0a\"},{\"id\":\"d41f9372-e91a-4370-81d5-2d9abb2cd593\"},{\"id\":\"8de0e6a3-c23e-4de5-8a5e-07378c88d0b8\"},{\"id\":\"9606161c-b071-43e2-ad55-3668be745007\"},{\"id\":\"c3b7b55a-5063-470a-b5d6-136091deb291\"},{\"id\":\"1ce14b5d-82c8-4505-9b02-7f693ffa4572\"},{\"id\":\"8be6aa99-4205-490e-9990-376b3ba9523a\"},{\"id\":\"cba993c4-11f9-47bd-ac79-19531e00deeb\"},{\"id\":\"af18b7f6-e402-4e64-bed8-130e7dad1cb7\"}],\"cells\":{\"06c0d6af-4724-4e7f-a033-ca6385d28f1b:6364288e-e686-480e-bf85-7c87bc68e7b2\":{\"value\":\"Group\"},\"06c0d6af-4724-4e7f-a033-ca6385d28f1b:d441e9ef-181d-4cea-a542-346bdbd467af\":{\"value\":\"Example\"},\"a73c69b6-e790-48f9-900a-ee0a9bb4fe1e:6364288e-e686-480e-bf85-7c87bc68e7b2\":{\"value\":\"Grains\"},\"a73c69b6-e790-48f9-900a-ee0a9bb4fe1e:d441e9ef-181d-4cea-a542-346bdbd467af\":{\"value\":\"Rolled oats\"},\"0d12a624-2838-45a5-a1ea-a68d1acb707d:6364288e-e686-480e-bf85-7c87bc68e7b2\":{\"value\":\"Protein\"},\"0d12a624-2838-45a5-a1ea-a68d1acb707d:d441e9ef-181d-4cea-a542-346bdbd467af\":{\"value\":\"Tofu\"},\"0d823a59-3db4-41be-87f4-5adf4341b7d2:6364288e-e686-480e-bf85-7c87bc68e7b2\":{\"value\":\"Vegetables\"},\"0d823a59-3db4-41be-87f4-5adf4341b7d2:d441e9ef-181d-4cea-a542-346bdbd467af\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"name\":\"Ingredients\",\"sheet\":\"97082178-bfd9-4a98-b66a-4ee201bc338e\",\"header\":\"dcc64688-978e-4e67-bcd8-396af4a37f05\",\"columns\":[{\"id\":\"5176f3ab-8fdb-40ad-b32e-a6c05961d17c\",\"name\":\"Ingredient\",\"column\":\"7a6443ed-d4be-4b08-b6a5-456286346d01\"},{\"id\":\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\",\"name\":\"Serving (g)\",\"column\":\"624ea57b-4119-4268-978a-44740c9a08a3\"},{\"id\":\"de6c8c3e-0307-464a-9c79-9596b3fb064f\",\"name\":\"Calories (kcal)\",\"column\":\"6144d952-36eb-48c0-9cc8-d81e0975046a\"},{\"id\":\"ad0baa94-b5ab-445b-954a-d0d010ecde7c\",\"name\":\"Protein (g)\",\"column\":\"23169d0b-42a1-478c-ad8a-acb219d32325\"},{\"id\":\"c55cf5c0-5b00-4edf-b8bb-a22b5e67acda\",\"name\":\"Conversion Unit\",\"column\":\"5fad4f30-6682-485f-af1c-6a043e2f04c3\"},{\"id\":\"8dddd96d-27fe-4ab5-ba89-f0415da51bf5\",\"name\":\"Calories per g\",\"column\":\"e8091d02-54c2-4a98-be95-7551e2e216bc\"}],\"rows\":[\"d6880568-88e7-4240-a023-3ce5a3a4030c\",\"30f57e14-3ccf-4677-bfaa-17d93727fab5\",\"3749d51a-b86b-4235-abf5-1eddb92e2209\",\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7\",\"be39ed74-3f94-413e-ab6c-f32d477aac15\",\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d\",\"38df9c60-0ff3-49d2-8f5d-433887a69498\",\"ccf63c9f-9773-461e-b173-e0bba17ac1f6\",\"71c132cf-74f6-4510-9651-2322d7e615f6\",\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a\",\"14979610-57d2-4c0f-9eea-729068745efb\",\"6563f050-c2bc-43e1-8276-3e4341fe4c3d\"]},{\"id\":\"25a2af14-e07b-489d-948c-df6926a6bb0e\",\"name\":\"Meals\",\"sheet\":\"9299649f-329e-4bf4-9632-fb96af3bd511\",\"header\":\"8484982c-b040-4ea4-bb16-e797a560cdbe\",\"columns\":[{\"id\":\"7be7f8fb-4145-4331-b49c-4228c09a1a61\",\"name\":\"Meal\",\"column\":\"869a67fd-98d7-460d-b342-4b96e05c5528\"},{\"id\":\"b71e2880-c721-421d-8c92-b9697d67f416\",\"name\":\"Ingredient\",\"column\":\"36aae49b-0990-4569-b504-36a271a11795\"},{\"id\":\"bd86df45-0e0a-4d3f-b3c7-a0b01c7bba91\",\"name\":\"Amount (g)\",\"column\":\"41f38fab-8a82-423d-a3b1-e4f34910e431\"},{\"id\":\"6c6df1ac-fc8e-4001-a4d1-666f26876ef5\",\"name\":\"Calories\",\"column\":\"5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\"},{\"id\":\"bd198903-cd94-41e1-ab59-d668602cf654\",\"name\":\"Notes\",\"column\":\"dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\"}],\"rows\":[\"14074b75-83ab-4125-90f3-0239906a99dc\",\"997d198d-cc9a-45de-a7f2-9569c347887b\",\"0af4bbb6-5664-4a3f-912b-514b914f80c1\",\"26abc631-013d-420d-8786-4bd5127fa15d\",\"9407f96a-f6ac-435a-aa6c-3b019960d35a\",\"8a166fcd-5533-4a82-9081-28e373f90a0e\"]},{\"id\":\"079f80d5-cf6f-4993-99a4-fe8dcbf2af3a\",\"name\":\"Master\",\"sheet\":\"1effff91-fcf0-4546-9577-e0deb2cfd100\",\"header\":\"6d2950e4-1472-4498-af54-573d6377adcd\",\"columns\":[{\"id\":\"a77c179f-f444-4954-87ff-7bde554c3bac\",\"name\":\"Date\",\"column\":\"4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\"},{\"id\":\"6014b178-aaf6-4f99-8133-6634490bf062\",\"name\":\"Food\",\"column\":\"e73656be-5be7-4280-b09e-c3f98bc6cde5\"},{\"id\":\"0534ff36-eb6e-4bbf-9d45-d419abf15f58\",\"name\":\"Amount (g)\",\"column\":\"a513da15-f521-4e3e-a90e-4ad44f28b391\"},{\"id\":\"5aa3439d-2017-4c78-afe7-63b18d82efa1\",\"name\":\"Calories\",\"column\":\"e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\"},{\"id\":\"a141eafd-da60-4061-a368-d920a3fd36f9\",\"name\":\"Protein (g)\",\"column\":\"b2e30624-07ba-4858-9563-a4944243556a\"},{\"id\":\"a1caa9cc-67ae-4452-8f27-9c608b7376cf\",\"name\":\"Notes\",\"column\":\"1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\"}],\"rows\":[\"5ca3843c-48a4-4606-9801-4700de9b7dde\",\"5d3c89d1-519e-4d49-9178-ed0422831b60\",\"b4d04ed0-6990-4cad-b747-109290849190\",\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07\"]},{\"id\":\"ed742c78-5eed-4ee5-b5e9-1ecf23ccb87d\",\"name\":\"Units\",\"sheet\":\"58deb726-feb9-4d1d-92d1-9de90ae2f7e8\",\"header\":\"f4735dbf-5629-411c-9de7-32725f082541\",\"columns\":[{\"id\":\"3c2b6ba9-5cda-422d-9424-aa119a40f182\",\"name\":\"Unit\",\"column\":\"6bbd06e0-838e-4dbd-a804-449322c9ba0d\"},{\"id\":\"2dc47465-238a-4d67-99f9-7811a37e2515\",\"name\":\"Grams\",\"column\":\"000bd87e-7945-4e82-a67f-819445e30415\"}],\"rows\":[\"85a2f20a-7bae-4c69-812e-e9e2ceb2347f\",\"105ec807-74cb-49fc-8467-01eb3febe4c1\",\"14546d85-83be-4a39-a3c7-9668d5633c93\"]},{\"id\":\"00e72931-d0ab-4eb7-ac88-98cae14b9f17\",\"name\":\"FoodGroups\",\"sheet\":\"3a2397b0-7061-4380-81fe-c3334fae2dab\",\"header\":\"06c0d6af-4724-4e7f-a033-ca6385d28f1b\",\"columns\":[{\"id\":\"6923fad6-659c-4e4f-9ef3-9a101ce1d0fd\",\"name\":\"Group\",\"column\":\"6364288e-e686-480e-bf85-7c87bc68e7b2\"},{\"id\":\"e73b5efd-d6bc-47f4-8527-4d5b070fbd88\",\"name\":\"Example\",\"column\":\"d441e9ef-181d-4cea-a542-346bdbd467af\"}],\"rows\":[\"a73c69b6-e790-48f9-900a-ee0a9bb4fe1e\",\"0d12a624-2838-45a5-a1ea-a68d1acb707d\",\"0d823a59-3db4-41be-87f4-5adf4341b7d2\"]}],\"names\":[],\"pickerSources\":{}}"
Received: "{\"schema\":1,\"id\":\"52a37cde-30fd-4bfc-ab3e-41f1462eac1c\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"97082178-bfd9-4a98-b66a-4ee201bc338e\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"7a6443ed-d4be-4b08-b6a5-456286346d01\",\"label\":\"A\",\"width\":145},{\"id\":\"624ea57b-4119-4268-978a-44740c9a08a3\",\"label\":\"B\",\"width\":145},{\"id\":\"6144d952-36eb-48c0-9cc8-d81e0975046a\",\"label\":\"C\",\"width\":145},{\"id\":\"23169d0b-42a1-478c-ad8a-acb219d32325\",\"label\":\"D\",\"width\":145},{\"id\":\"5fad4f30-6682-485f-af1c-6a043e2f04c3\",\"label\":\"E\",\"width\":145},{\"id\":\"e8091d02-54c2-4a98-be95-7551e2e216bc\",\"label\":\"F\",\"width\":145},{\"id\":\"70d41e0e-1fa3-4826-acf8-e3c61882e068\",\"label\":\"G\",\"width\":145},{\"id\":\"606958d2-49a0-46bd-92b2-cb5d43b73ab0\",\"label\":\"H\",\"width\":145},{\"id\":\"cabbbeb2-3265-4135-bb23-b2f10184c49f\",\"label\":\"I\",\"width\":145},{\"id\":\"6fac8fd2-e8b8-4979-8823-419423866f12\",\"label\":\"J\",\"width\":145},{\"id\":\"58c414ef-d1fb-4d24-99c8-f0e23540dad6\",\"label\":\"K\",\"width\":145},{\"id\":\"b46d9a93-7e96-4033-818c-96de50492a02\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"dcc64688-978e-4e67-bcd8-396af4a37f05\"},{\"id\":\"d6880568-88e7-4240-a023-3ce5a3a4030c\"},{\"id\":\"30f57e14-3ccf-4677-bfaa-17d93727fab5\"},{\"id\":\"3749d51a-b86b-4235-abf5-1eddb92e2209\"},{\"id\":\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7\"},{\"id\":\"be39ed74-3f94-413e-ab6c-f32d477aac15\"},{\"id\":\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d\"},{\"id\":\"38df9c60-0ff3-49d2-8f5d-433887a69498\"},{\"id\":\"ccf63c9f-9773-461e-b173-e0bba17ac1f6\"},{\"id\":\"71c132cf-74f6-4510-9651-2322d7e615f6\"},{\"id\":\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a\"},{\"id\":\"14979610-57d2-4c0f-9eea-729068745efb\"},{\"id\":\"6563f050-c2bc-43e1-8276-3e4341fe4c3d\"},{\"id\":\"1e21122d-3d8d-4916-9f12-b450ddd79b4e\"},{\"id\":\"c20dc86f-9f14-413e-af91-9e089b2d69fc\"},{\"id\":\"a5540b06-ddb7-49c7-aa17-9d070ffcdfe2\"},{\"id\":\"ad2c23af-f9cc-4ee3-bc19-8fe5780a3d0f\"},{\"id\":\"cdc34abe-7304-49f0-a725-6b806b096362\"},{\"id\":\"427c8d24-0066-45d2-b24a-073904d038a8\"},{\"id\":\"20576f92-5627-4b3e-b31f-8d7671cdc00a\"},{\"id\":\"133c1b5e-e665-4de8-aaf3-bed4ebc3c0c9\"},{\"id\":\"8793e169-e48e-46ab-96dd-11e214039a8a\"},{\"id\":\"bd05c98a-da03-43d3-95f1-154e504507d2\"},{\"id\":\"825861da-e147-4ffe-963b-b608cfd8b08b\"},{\"id\":\"5042530e-a7a4-4499-9ce3-6674bb4051d6\"},{\"id\":\"af16f1ff-06df-4810-9c16-aadb848e1514\"},{\"id\":\"4ddf5e86-e0e2-4af0-af75-5273dd063477\"},{\"id\":\"00789e18-b5f2-41d9-a95b-a4e89a13f2d3\"},{\"id\":\"498ac24b-f018-45c1-ad46-635ddf43b42c\"},{\"id\":\"3ce27b34-aa33-446e-bf3b-cdadb434c1cc\"},{\"id\":\"03072b84-b466-4273-b7f1-7c05d189d333\"},{\"id\":\"77463d55-e9f6-4823-9265-b8d40d6200ad\"},{\"id\":\"4eebe177-63bb-468e-aa15-15825157fe9d\"},{\"id\":\"84b9c95b-cc71-4d9a-aa91-526e40e3f6b2\"},{\"id\":\"f50140e0-08c0-4c52-ac66-790e9dc1292c\"},{\"id\":\"126e01ce-c7bc-4047-8456-d8bfe7c0a2b7\"},{\"id\":\"9d3cb6cd-d420-4b5d-8a27-6e2f77586f25\"},{\"id\":\"58f5b461-45ed-4c6d-8e14-f75c4d92a764\"},{\"id\":\"351950e4-7bfa-4d16-a0f0-6a1da1bef37f\"},{\"id\":\"58183197-60ca-4c94-b2fa-f49385151f5f\"},{\"id\":\"303f31c0-fef0-49af-aa63-f1622f4770b6\"},{\"id\":\"98c4b4b5-2c6e-4e3e-9405-8882a28e9b73\"},{\"id\":\"af936709-0cad-418d-842d-92fbbfdf5b00\"},{\"id\":\"561cfe18-11cd-4b9a-83f0-40f9abab35c8\"},{\"id\":\"c6cc88d8-fe60-408a-bf2a-da6bcfe2d9e4\"},{\"id\":\"8213158d-49c5-4241-ae54-cdcad6ca5668\"},{\"id\":\"ea9d7b50-cbc9-473f-b9a0-95cfbdbeb9e9\"},{\"id\":\"1c8dd356-96cb-4e65-866f-2a2306fc9ee7\"},{\"id\":\"1cb2154c-39f9-41ff-865a-40b52b677ad7\"},{\"id\":\"4cb48879-3af0-4f3c-a2f6-9f77f5885588\"},{\"id\":\"48cb461d-4a90-4b1a-8da4-ecb6f46f41d3\"},{\"id\":\"c6a49e64-01d5-4c7f-b83a-fd9aef43ea5f\"},{\"id\":\"35fb460a-0244-432b-ba1b-acad63f30351\"},{\"id\":\"71577016-54a5-4620-8abb-1d4a197b52e3\"},{\"id\":\"004e1089-194f-44e9-b5d6-fa4304e2568e\"},{\"id\":\"dc33eb52-4e9d-4aa4-85fd-698a49e58757\"},{\"id\":\"97584b08-a5eb-4c70-924a-b4a460b02c4a\"},{\"id\":\"5e9afd0c-9c36-45d2-a0b1-d3f92e9b1bd8\"},{\"id\":\"22c4c42e-c216-40c1-b9e6-fc915b3a83de\"},{\"id\":\"b0af36e5-c3c9-4efd-9cc8-91241998173a\"},{\"id\":\"4163a06f-218c-47b8-afb4-0daf8b07bd73\"},{\"id\":\"d515bebc-e37b-44d8-8b4a-d65385d94093\"},{\"id\":\"26f8e569-375b-48eb-9df8-19189a738844\"},{\"id\":\"4c836969-1403-44f7-8d8f-530865eea2a3\"},{\"id\":\"f5a44de9-a2db-45d7-8ad5-8c38993f5065\"},{\"id\":\"4252b5d2-5649-4eb9-aa1a-2f08cc63f144\"},{\"id\":\"b5b87089-06be-4eb9-bdf7-0da250bd07d3\"},{\"id\":\"d011f9cb-5cda-4b33-a249-6fca40a03de7\"},{\"id\":\"5d7e1f60-cff1-4e73-a189-6ce6e9023692\"},{\"id\":\"67a35e0d-2907-4ff0-9ab8-de74ee9e8016\"},{\"id\":\"49948828-bc58-4ae1-b6cb-55231c623b0f\"},{\"id\":\"367326b9-b0ce-4d84-8a67-161fa88c9209\"},{\"id\":\"ebf9b2f8-ceca-4d09-9a93-018465b6bdeb\"},{\"id\":\"8c7409bb-92b9-44b1-b75d-03e215c40ae6\"},{\"id\":\"48b2a6cf-c687-42d2-a487-d5b8f143cd61\"},{\"id\":\"b5b794cd-e1d2-4fb2-949e-3d114153d1bb\"},{\"id\":\"f52590c5-b032-4a44-a060-638db855653e\"},{\"id\":\"a867aa33-1ed1-493c-b798-68c98f25e464\"},{\"id\":\"a08fb5d2-ff1f-468f-b819-fd21c3a5a2c0\"},{\"id\":\"9d9d007d-3620-494f-86fb-925b99013ecb\"}],\"cells\":{\"dcc64688-978e-4e67-bcd8-396af4a37f05:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Ingredient\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":\"Serving (g)\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":\"Calories (kcal)\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":\"Protein (g)\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"Conversion Unit\"},\"dcc64688-978e-4e67-bcd8-396af4a37f05:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"value\":\"Calories per g\"},\"d6880568-88e7-4240-a023-3ce5a3a4030c:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Rolled oats\"},\"d6880568-88e7-4240-a023-3ce5a3a4030c:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":40},\"d6880568-88e7-4240-a023-3ce5a3a4030c:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":150},\"d6880568-88e7-4240-a023-3ce5a3a4030c:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":5},\"d6880568-88e7-4240-a023-3ce5a3a4030c:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"cup\"},\"d6880568-88e7-4240-a023-3ce5a3a4030c:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Greek yogurt\"},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":170},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":100},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":17},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"tub\"},\"30f57e14-3ccf-4677-bfaa-17d93727fab5:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"3749d51a-b86b-4235-abf5-1eddb92e2209:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Blueberries\"},\"3749d51a-b86b-4235-abf5-1eddb92e2209:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"3749d51a-b86b-4235-abf5-1eddb92e2209:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":57},\"3749d51a-b86b-4235-abf5-1eddb92e2209:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":0.7},\"3749d51a-b86b-4235-abf5-1eddb92e2209:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"3749d51a-b86b-4235-abf5-1eddb92e2209:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Red lentils\"},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":116},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":9},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"be39ed74-3f94-413e-ab6c-f32d477aac15:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Brown rice\"},\"be39ed74-3f94-413e-ab6c-f32d477aac15:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"be39ed74-3f94-413e-ab6c-f32d477aac15:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":123},\"be39ed74-3f94-413e-ab6c-f32d477aac15:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":2.7},\"be39ed74-3f94-413e-ab6c-f32d477aac15:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"be39ed74-3f94-413e-ab6c-f32d477aac15:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Chickpeas\"},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":164},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":8.9},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"38df9c60-0ff3-49d2-8f5d-433887a69498:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Baby spinach\"},\"38df9c60-0ff3-49d2-8f5d-433887a69498:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":30},\"38df9c60-0ff3-49d2-8f5d-433887a69498:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":7},\"38df9c60-0ff3-49d2-8f5d-433887a69498:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":0.9},\"38df9c60-0ff3-49d2-8f5d-433887a69498:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"cup\"},\"38df9c60-0ff3-49d2-8f5d-433887a69498:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Salmon\"},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":208},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":20},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"ccf63c9f-9773-461e-b173-e0bba17ac1f6:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"71c132cf-74f6-4510-9651-2322d7e615f6:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Avocado\"},\"71c132cf-74f6-4510-9651-2322d7e615f6:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"71c132cf-74f6-4510-9651-2322d7e615f6:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":160},\"71c132cf-74f6-4510-9651-2322d7e615f6:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":2},\"71c132cf-74f6-4510-9651-2322d7e615f6:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"71c132cf-74f6-4510-9651-2322d7e615f6:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Olive oil\"},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":14},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":119},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":0},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"tbsp\"},\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"14979610-57d2-4c0f-9eea-729068745efb:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Egg\"},\"14979610-57d2-4c0f-9eea-729068745efb:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":50},\"14979610-57d2-4c0f-9eea-729068745efb:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":72},\"14979610-57d2-4c0f-9eea-729068745efb:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":6.3},\"14979610-57d2-4c0f-9eea-729068745efb:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"each\"},\"14979610-57d2-4c0f-9eea-729068745efb:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Tofu\"},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:624ea57b-4119-4268-978a-44740c9a08a3\":{\"value\":100},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:6144d952-36eb-48c0-9cc8-d81e0975046a\":{\"value\":144},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:23169d0b-42a1-478c-ad8a-acb219d32325\":{\"value\":17},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:5fad4f30-6682-485f-af1c-6a043e2f04c3\":{\"value\":\"g\"},\"6563f050-c2bc-43e1-8276-3e4341fe4c3d:e8091d02-54c2-4a98-be95-7551e2e216bc\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"de6c8c3e-0307-464a-9c79-9596b3fb064f\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"columns\":[\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"1e21122d-3d8d-4916-9f12-b450ddd79b4e:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Demo imported ingredients 1\"},\"c20dc86f-9f14-413e-af91-9e089b2d69fc:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Demo imported ingredients 2\"},\"a5540b06-ddb7-49c7-aa17-9d070ffcdfe2:7a6443ed-d4be-4b08-b6a5-456286346d01\":{\"value\":\"Demo imported ingredients 3\"}},\"groups\":[],\"validations\":[]},{\"id\":\"9299649f-329e-4bf4-9632-fb96af3bd511\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"869a67fd-98d7-460d-b342-4b96e05c5528\",\"label\":\"A\",\"width\":145},{\"id\":\"36aae49b-0990-4569-b504-36a271a11795\",\"label\":\"B\",\"width\":145},{\"id\":\"41f38fab-8a82-423d-a3b1-e4f34910e431\",\"label\":\"C\",\"width\":145},{\"id\":\"5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\",\"label\":\"D\",\"width\":145},{\"id\":\"dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\",\"label\":\"E\",\"width\":145},{\"id\":\"bfe0f581-8d4e-4491-b96c-82c1a03d3f0f\",\"label\":\"F\",\"width\":145},{\"id\":\"314bcf44-452a-4a4f-b9e5-a7aa5550770e\",\"label\":\"G\",\"width\":145},{\"id\":\"4191503e-f641-4609-81b1-f4bee07b99c8\",\"label\":\"H\",\"width\":145},{\"id\":\"82384891-9c42-41b7-a0db-b69a9374dc54\",\"label\":\"I\",\"width\":145},{\"id\":\"728eafc4-1707-46da-a7ca-f814c665de27\",\"label\":\"J\",\"width\":145},{\"id\":\"6d1f53fe-4ba3-4d51-8923-0455772d7d3a\",\"label\":\"K\",\"width\":145},{\"id\":\"0932ec2b-2860-4658-81a7-60d94a05f0a9\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"8484982c-b040-4ea4-bb16-e797a560cdbe\"},{\"id\":\"14074b75-83ab-4125-90f3-0239906a99dc\"},{\"id\":\"997d198d-cc9a-45de-a7f2-9569c347887b\"},{\"id\":\"0af4bbb6-5664-4a3f-912b-514b914f80c1\"},{\"id\":\"26abc631-013d-420d-8786-4bd5127fa15d\"},{\"id\":\"9407f96a-f6ac-435a-aa6c-3b019960d35a\"},{\"id\":\"8a166fcd-5533-4a82-9081-28e373f90a0e\"},{\"id\":\"a9ae9c90-3871-4fa9-9eb3-e79a88795855\"},{\"id\":\"ee457745-ba6f-46b4-aff0-f7c06fe087ce\"},{\"id\":\"3713022f-eef9-45c9-98a9-d44f0e90cdce\"},{\"id\":\"c5d9feea-3a94-4f31-bba6-e1e7ad1190ad\"},{\"id\":\"e87dc5ba-c917-4acc-bae6-2b67135357e6\"},{\"id\":\"d76455c5-ecec-46e3-8999-a9b0e1a7ca39\"},{\"id\":\"06ca1538-a040-4431-8881-63d9438b3b3f\"},{\"id\":\"b42a4bcc-01dc-45e5-a4b5-5b75f5d59350\"},{\"id\":\"7f8a4c26-a447-40b5-a54c-61887313fb6d\"},{\"id\":\"819e3062-5cfe-4588-8013-e21c6b16731c\"},{\"id\":\"ecfe19b8-b96d-48f2-94a8-878672487f38\"},{\"id\":\"d1edfe59-43ea-4d84-bd7a-9bf48c63d983\"},{\"id\":\"3bf0ff01-4cfb-4b07-b328-79d4b40d0a3b\"},{\"id\":\"1c949659-99aa-4f0d-99d5-665009aaba32\"},{\"id\":\"84734951-a7ec-4e4d-b238-5c6336984ba8\"},{\"id\":\"06e8313f-0826-49bf-b6d2-0e28b9ce2fa1\"},{\"id\":\"b0d7b97b-2b14-44c9-a2de-d9301b46183f\"},{\"id\":\"35625fd1-de1e-4aa3-a3c7-9dfe21be007a\"},{\"id\":\"a1700a0b-6231-4a43-97b3-6448b4f17a78\"},{\"id\":\"689b6b6f-f791-41ba-a0fd-321882739cfb\"},{\"id\":\"d1b3e4f8-9bdc-4a18-ba7e-e56e12d90e21\"},{\"id\":\"40c91fe7-0adc-43fb-9786-c9665d1ed49a\"},{\"id\":\"27f838ee-362e-4975-9760-d37a8a68f2e7\"},{\"id\":\"4df8b23e-9ea2-4285-a45a-3d6e2afb5664\"},{\"id\":\"70448b35-f941-426e-8873-54ce148df15a\"},{\"id\":\"25aba012-937a-48ec-8d03-0fcddeeb0971\"},{\"id\":\"c6614f72-6865-4a75-8ff4-bcfcea915a85\"},{\"id\":\"6ac30cf3-dc8f-4943-8f5b-e5aab94e43e8\"},{\"id\":\"7cbae0ad-eefe-4b96-a446-d2a2326d08a7\"},{\"id\":\"4ad463f4-a658-4086-a23a-a62b5e18ddba\"},{\"id\":\"84f8b588-98af-4d60-925f-20bb3edc3d5f\"},{\"id\":\"0668e244-4eef-4705-9961-805f0c78e941\"},{\"id\":\"460c1647-ab32-4c24-a7aa-e15bafaa3bd1\"},{\"id\":\"d687309e-5576-4dc7-aed3-ac51a405ec66\"},{\"id\":\"2387440c-63d8-4637-b170-ca1d81ff3f1b\"},{\"id\":\"f77a22ca-e669-47ad-97f1-e706993a531c\"},{\"id\":\"8ec7b924-0b50-4ffe-aa14-b6accc75d45f\"},{\"id\":\"0d9fb9f6-7314-4926-96c6-74e58e475b34\"},{\"id\":\"ed9c8bce-c78f-43b6-b71a-30970d2de49b\"},{\"id\":\"6bac8237-beb1-4704-8604-21a6ef8de7fc\"},{\"id\":\"3f682148-8438-48d1-b4ca-642b5dafd92b\"},{\"id\":\"b684cbd1-3dba-4174-8c0f-66b03c6b4976\"},{\"id\":\"a4fa9ba6-2be6-47c2-80d3-8162c0ab570f\"},{\"id\":\"9a9d94a0-4329-4971-b8e8-cb0e955eae66\"},{\"id\":\"53c5d3f6-6885-4d55-aa3a-73f689cbe458\"},{\"id\":\"0138cf58-ed28-4d43-9039-3008c5caae4a\"},{\"id\":\"0aceff79-954e-46af-ba0d-a8159d45427b\"},{\"id\":\"a033d559-74f2-47d7-b32b-aa1d908b137c\"},{\"id\":\"69cba438-eb15-4c3b-9525-10daea020629\"},{\"id\":\"f969f0c6-4540-4fd6-8e78-e41e5cd828c7\"},{\"id\":\"a14dacb8-742b-41cf-aea4-de660db5f9fa\"},{\"id\":\"5f32764d-6efd-4e07-b412-f0c20d9ca221\"},{\"id\":\"a2144737-6c62-4f8f-b091-3959a54c9a4a\"},{\"id\":\"0c4d0ca9-2cf6-438f-8c60-18eddc27dc09\"},{\"id\":\"f4d5642f-bb80-4882-9d6b-d069cfaa8c1a\"},{\"id\":\"d719d08e-1cfb-4fc4-ae48-50637310e752\"},{\"id\":\"0ab55dad-d215-4d61-936e-7ad8241cf871\"},{\"id\":\"35bf71ce-b6e0-4883-8c77-66f1a37e194a\"},{\"id\":\"3658aefc-53a1-48c0-9fba-3c4638662354\"},{\"id\":\"97c98af5-7afc-44f4-96cd-53709225d2e3\"},{\"id\":\"b1a04305-b33e-498f-81b3-e2ddfd2d1e3e\"},{\"id\":\"54f2a8d3-0979-4693-bc65-e0b6833d4477\"},{\"id\":\"d12d0319-19d1-4419-816e-954ae20feaa3\"},{\"id\":\"5527ca57-5c9b-4825-b3d9-a8c0226ec2bd\"},{\"id\":\"a62d9868-5519-4b74-b7e5-ad775fc96260\"},{\"id\":\"0148b3e0-9eac-4e41-b646-229120eb5039\"},{\"id\":\"c07bba06-3fef-4fe6-be8e-3db02ef18b28\"},{\"id\":\"5001083f-d479-46ce-b16f-7e38887d905a\"},{\"id\":\"de355e0f-9daa-474f-8d1e-224a77a994df\"},{\"id\":\"9b138069-efda-43c6-9af5-af28ed94f4c4\"},{\"id\":\"afe0ac6a-19ee-4856-954a-a131d106297f\"},{\"id\":\"9a66c797-c10c-41bd-9de6-2c28f75c21f3\"},{\"id\":\"5ed6a74d-5fe7-4cb0-ad44-18a8b24fc3d2\"},{\"id\":\"cb1969bf-c076-43bb-ab1d-ebd4d7bdef2d\"},{\"id\":\"80b0ce8c-a055-4400-8df1-095fc93ecb08\"},{\"id\":\"db8da794-0a82-4205-9bc9-3b0a5e63242a\"},{\"id\":\"bbdafd0d-fb04-43b7-a21f-e06133008cb5\"},{\"id\":\"34deb4cc-36ac-4d87-b644-f3ef99f3b2ea\"},{\"id\":\"68d09b4e-440c-4419-9d44-db8198a478be\"},{\"id\":\"9ce9c81c-9387-454f-9c3d-c344abdcc32e\"},{\"id\":\"22af9c82-8a4b-4617-947d-646420f2f259\"},{\"id\":\"8cbb41e3-7583-4f08-be82-725eee13fedf\"},{\"id\":\"7166a90b-9bf9-4cee-b306-d7731865e1f3\"},{\"id\":\"8753b39e-6399-49aa-8d6a-4f028384e735\"},{\"id\":\"a95a0376-9362-4f6e-8858-c7dceb765de1\"},{\"id\":\"1119357e-5f5b-44ee-b745-9832996df102\"},{\"id\":\"86775a6f-45bb-437c-a6cb-dd294e854819\"},{\"id\":\"384d2c67-a7dc-45fb-a22e-bcfec0ad9001\"},{\"id\":\"51861a4d-74fe-42e5-a5a5-f50246f925fe\"},{\"id\":\"a49fc23f-cdc2-4337-a248-ae8426ee40b6\"},{\"id\":\"0bd76b0c-1d85-4622-b7e5-333ed75f6c2d\"},{\"id\":\"3ade1954-98be-4353-8888-74a03b17a3ec\"},{\"id\":\"43a3917f-7e8b-4b98-a3e7-498105749b48\"}],\"cells\":{\"8484982c-b040-4ea4-bb16-e797a560cdbe:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Meal\"},\"8484982c-b040-4ea4-bb16-e797a560cdbe:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Ingredient\"},\"8484982c-b040-4ea4-bb16-e797a560cdbe:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":\"Amount (g)\"},\"8484982c-b040-4ea4-bb16-e797a560cdbe:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":\"Calories\"},\"8484982c-b040-4ea4-bb16-e797a560cdbe:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Notes\"},\"14074b75-83ab-4125-90f3-0239906a99dc:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Blueberry breakfast\"},\"14074b75-83ab-4125-90f3-0239906a99dc:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Rolled oats\"},\"14074b75-83ab-4125-90f3-0239906a99dc:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":60},\"14074b75-83ab-4125-90f3-0239906a99dc:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":225},\"14074b75-83ab-4125-90f3-0239906a99dc:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Photo: breakfast-demo.png\"},\"997d198d-cc9a-45de-a7f2-9569c347887b:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Blueberry breakfast\"},\"997d198d-cc9a-45de-a7f2-9569c347887b:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Greek yogurt\"},\"997d198d-cc9a-45de-a7f2-9569c347887b:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":170},\"997d198d-cc9a-45de-a7f2-9569c347887b:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":100},\"997d198d-cc9a-45de-a7f2-9569c347887b:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"High-protein breakfast\"},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Blueberry breakfast\"},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Blueberries\"},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":80},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":46},\"0af4bbb6-5664-4a3f-912b-514b914f80c1:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Fresh fruit\"},\"26abc631-013d-420d-8786-4bd5127fa15d:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Lentil bowl\"},\"26abc631-013d-420d-8786-4bd5127fa15d:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Red lentils\"},\"26abc631-013d-420d-8786-4bd5127fa15d:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":180},\"26abc631-013d-420d-8786-4bd5127fa15d:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":209},\"26abc631-013d-420d-8786-4bd5127fa15d:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Batch cooked\"},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Lentil bowl\"},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Baby spinach\"},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":30},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":7},\"9407f96a-f6ac-435a-aa6c-3b019960d35a:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Add after cooking\"},\"8a166fcd-5533-4a82-9081-28e373f90a0e:869a67fd-98d7-460d-b342-4b96e05c5528\":{\"value\":\"Salmon rice bowl\"},\"8a166fcd-5533-4a82-9081-28e373f90a0e:36aae49b-0990-4569-b504-36a271a11795\":{\"value\":\"Salmon\"},\"8a166fcd-5533-4a82-9081-28e373f90a0e:41f38fab-8a82-423d-a3b1-e4f34910e431\":{\"value\":150},\"8a166fcd-5533-4a82-9081-28e373f90a0e:5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\":{\"value\":312},\"8a166fcd-5533-4a82-9081-28e373f90a0e:dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"1effff91-fcf0-4546-9577-e0deb2cfd100\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\",\"label\":\"A\",\"width\":145},{\"id\":\"e73656be-5be7-4280-b09e-c3f98bc6cde5\",\"label\":\"B\",\"width\":145},{\"id\":\"a513da15-f521-4e3e-a90e-4ad44f28b391\",\"label\":\"C\",\"width\":145},{\"id\":\"e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\",\"label\":\"D\",\"width\":145},{\"id\":\"b2e30624-07ba-4858-9563-a4944243556a\",\"label\":\"E\",\"width\":145},{\"id\":\"1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\",\"label\":\"F\",\"width\":145},{\"id\":\"e79dffae-d94c-455e-a384-d921df6f503b\",\"label\":\"G\",\"width\":145},{\"id\":\"c039a489-bd49-44b8-88f2-a0d6ee5e0380\",\"label\":\"H\",\"width\":145},{\"id\":\"a837505e-f0e2-4e5a-b200-b0c1eaee707d\",\"label\":\"I\",\"width\":145},{\"id\":\"28cfd73b-a212-4269-84a3-8cbbc63eda5c\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"6d2950e4-1472-4498-af54-573d6377adcd\"},{\"id\":\"5ca3843c-48a4-4606-9801-4700de9b7dde\"},{\"id\":\"5d3c89d1-519e-4d49-9178-ed0422831b60\"},{\"id\":\"b4d04ed0-6990-4cad-b747-109290849190\"},{\"id\":\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07\"},{\"id\":\"15a99d1e-13b6-4fdb-a255-bed00e1d9ba2\"},{\"id\":\"3e80e776-89b4-4b8a-b0b4-e75d47594ed4\"},{\"id\":\"a04d7d1e-47d7-4093-88ea-ab7fbe6260e1\"},{\"id\":\"c7030c04-1cc2-49a6-bafe-77776bb94bc9\"},{\"id\":\"93bd358d-bae6-4c46-8614-19b1e4214ace\"},{\"id\":\"38d38d39-9385-404d-b5a1-d5c5cf92c452\"},{\"id\":\"5ad0dd0d-74ff-4d3c-8830-640d75c930de\"},{\"id\":\"f1f31e74-51b0-491f-9bc5-a5e353bd7231\"},{\"id\":\"5aab66e6-b2f6-4116-9166-8a7fad08952f\"},{\"id\":\"dcf9df0f-f535-4c66-8d1f-6061ea1e76a1\"},{\"id\":\"edd7f6ab-0351-4160-a24e-f3e31530b083\"},{\"id\":\"06f7de72-2c98-436d-bfd2-5442dcf3d933\"},{\"id\":\"54b356d2-3c07-49d6-ac28-a0366de55fdb\"},{\"id\":\"1d54e42e-8ae1-434e-b5de-e41af3424249\"},{\"id\":\"47a037d1-4703-4074-b122-4bb77d3d3e28\"},{\"id\":\"12257259-a85a-4dd9-bab4-40252ba0f842\"},{\"id\":\"0137f049-ad9d-482d-a2cc-a794438a1886\"},{\"id\":\"7b74d3a0-77d4-407f-92ef-24d4c438cf9c\"},{\"id\":\"e1d9d24d-6dab-4e88-8f72-90dac36a322a\"},{\"id\":\"852d0479-f1d2-45fa-9099-c88610c3764b\"},{\"id\":\"0d44b08b-ef37-49f1-ba50-3194794bd64c\"},{\"id\":\"27b89f0a-e425-4611-aa90-c8fca54d6b35\"},{\"id\":\"a4db5d7a-fb6d-4c2d-8b1c-1f7983df73c9\"},{\"id\":\"6fdd7a77-45a5-43bb-8ba7-8f0f39eab18d\"},{\"id\":\"83445310-dfeb-4747-a78d-b656c91ef0fa\"},{\"id\":\"059d4fdb-62b3-4ad9-950f-abf6e0445aa1\"},{\"id\":\"0e196680-161c-42fa-b285-858ebe36dc4c\"},{\"id\":\"4c1413c0-897c-426a-a8d6-371772bcc63b\"},{\"id\":\"d309569c-11b6-41cc-81ad-a8c88a672557\"},{\"id\":\"bd353919-552d-455c-91bb-d3896d01e8b4\"},{\"id\":\"736e8153-91d9-4737-aad0-fc114d0bc6b4\"},{\"id\":\"dae2a0d0-7a66-4b1f-bdf3-b1ab0f6b7a9f\"},{\"id\":\"79d8f29d-0eff-4786-9ba6-e0a70972e5a0\"},{\"id\":\"6087148c-c2e6-43f9-8759-96a87df6b153\"},{\"id\":\"442ca90f-06d6-426d-b8e1-1ee66ffd42c5\"},{\"id\":\"4e57df4a-3029-4d1a-9204-e8081ebc177f\"},{\"id\":\"c1170540-e04a-423a-8b5a-f94b6509089c\"},{\"id\":\"7469fa56-a025-4c2e-9bf1-21478f206915\"},{\"id\":\"1a79a6c2-e97b-4481-867d-2b616cd76b5b\"},{\"id\":\"f5d48fe8-27a1-433e-9f36-c681a1a12769\"},{\"id\":\"2966f762-ebe0-4156-949a-40c886660559\"},{\"id\":\"1304b8ff-f071-456f-8b89-3d5bfd8a92d5\"},{\"id\":\"3d7208f9-b9d3-47c2-8b8b-17965434dfd6\"},{\"id\":\"5dbd3193-12dd-45e0-9d8f-46d2af6a6c20\"},{\"id\":\"0c6aa961-3c5c-43c8-be58-2e775b7f0da6\"},{\"id\":\"a7a49bb7-8906-46cb-b325-be8ed66f8da2\"},{\"id\":\"b3ba3611-67dc-4112-81ed-4c5d273ebaa8\"},{\"id\":\"a85994c3-66c7-43ee-a872-1f6ecdd860ac\"},{\"id\":\"d8f357f2-38c2-4436-88bd-7efca2db4fc3\"},{\"id\":\"bed30f1a-5a41-45d7-811a-57d9818c3241\"},{\"id\":\"d6936663-85c4-488a-849c-55ea8f49ef65\"},{\"id\":\"b59b9183-871f-4e77-b66b-63f8d2684a1f\"},{\"id\":\"7332b9c7-e957-4454-8163-b664f9eb5f0b\"},{\"id\":\"bfdf1ade-6183-4c8f-b807-c84a52f0a0a2\"},{\"id\":\"33558930-d4e1-4b87-9dfe-7fdc2a73ac6c\"},{\"id\":\"d38e1f6f-d24b-4b60-86b0-b8032fb4694e\"},{\"id\":\"a9fe1559-ce7f-4b3f-8923-c4d202c60434\"},{\"id\":\"9625e23d-7ebf-45f7-89ff-6ca6127a37f4\"},{\"id\":\"b528325e-7953-424d-82c7-8b22a53a1d7a\"},{\"id\":\"9ba337e2-28e8-4d2d-a34c-ae779d13cb0e\"},{\"id\":\"33b4d56a-ec81-4f12-a7c4-7e018009c36b\"},{\"id\":\"38e5f486-8632-4660-99c1-57ee0ecc8b18\"},{\"id\":\"03ced4ff-5c9f-4d5b-ba07-6cfd317d7b35\"},{\"id\":\"91e12074-6fa1-4028-a4d9-945dda6e0eeb\"},{\"id\":\"6edcd57b-a1d2-48a9-9f00-812de163f230\"},{\"id\":\"455e2646-039a-4323-b5b4-e715d8b11e51\"},{\"id\":\"0fe7300e-27df-4a80-800f-231ceba09dea\"},{\"id\":\"57de3bcd-26fc-4654-a582-a37c65c73f5f\"},{\"id\":\"51d2f495-5ea8-4602-a666-d87731bd656a\"},{\"id\":\"f2a7416c-6b5f-4849-85f6-e26467e33952\"},{\"id\":\"d974649e-6510-4fbe-98a2-27101fd7c915\"},{\"id\":\"b32c74e9-e286-4e72-9e88-5da40401403e\"},{\"id\":\"e25c7a8c-e3d6-448c-8902-ad862a836e78\"},{\"id\":\"36076237-98c8-42a8-9e2b-e361c6bba535\"},{\"id\":\"3e063e11-9263-4585-9aa7-d981a29d3d5e\"}],\"cells\":{\"6d2950e4-1472-4498-af54-573d6377adcd:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"Date\"},\"6d2950e4-1472-4498-af54-573d6377adcd:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Food\"},\"6d2950e4-1472-4498-af54-573d6377adcd:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":\"Amount (g)\"},\"6d2950e4-1472-4498-af54-573d6377adcd:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":\"Calories\"},\"6d2950e4-1472-4498-af54-573d6377adcd:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":\"Protein (g)\"},\"6d2950e4-1472-4498-af54-573d6377adcd:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Notes\"},\"5ca3843c-48a4-4606-9801-4700de9b7dde:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"2026-11-28\"},\"5ca3843c-48a4-4606-9801-4700de9b7dde:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Blueberry breakfast\"},\"5ca3843c-48a4-4606-9801-4700de9b7dde:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":310},\"5ca3843c-48a4-4606-9801-4700de9b7dde:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":371},\"5ca3843c-48a4-4606-9801-4700de9b7dde:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":23},\"5ca3843c-48a4-4606-9801-4700de9b7dde:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Breakfast\"},\"5d3c89d1-519e-4d49-9178-ed0422831b60:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"2026-11-28\"},\"5d3c89d1-519e-4d49-9178-ed0422831b60:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Lentil bowl\"},\"5d3c89d1-519e-4d49-9178-ed0422831b60:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":210},\"5d3c89d1-519e-4d49-9178-ed0422831b60:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":216},\"5d3c89d1-519e-4d49-9178-ed0422831b60:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":17},\"5d3c89d1-519e-4d49-9178-ed0422831b60:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Lunch\"},\"b4d04ed0-6990-4cad-b747-109290849190:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"2026-11-27\"},\"b4d04ed0-6990-4cad-b747-109290849190:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Salmon rice bowl\"},\"b4d04ed0-6990-4cad-b747-109290849190:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":350},\"b4d04ed0-6990-4cad-b747-109290849190:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":558},\"b4d04ed0-6990-4cad-b747-109290849190:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":35},\"b4d04ed0-6990-4cad-b747-109290849190:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Dinner\"},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\":{\"value\":\"2026-11-27\"},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:e73656be-5be7-4280-b09e-c3f98bc6cde5\":{\"value\":\"Greek yogurt\"},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:a513da15-f521-4e3e-a90e-4ad44f28b391\":{\"value\":170},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\":{\"value\":100},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:b2e30624-07ba-4858-9563-a4944243556a\":{\"value\":17},\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07:1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"93b7adef-466f-46d3-8d40-055bad1b04f5\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"85e8fb43-507a-4ba0-895f-b348dd2b7b05\",\"label\":\"A\",\"width\":145},{\"id\":\"2969c451-fc86-4848-8c42-220d118b9b41\",\"label\":\"B\",\"width\":145},{\"id\":\"b91fbadd-6244-407b-a663-c92dc5b89c6e\",\"label\":\"C\",\"width\":145},{\"id\":\"fab725d7-8202-4159-8e73-65e0bc3c840d\",\"label\":\"D\",\"width\":145},{\"id\":\"a5501743-f765-4dc5-920f-d72ddde42d3f\",\"label\":\"E\",\"width\":145},{\"id\":\"6eee7273-c661-483b-a460-b0d5578cce8d\",\"label\":\"F\",\"width\":145},{\"id\":\"7718eec5-407b-486f-9490-990b48946907\",\"label\":\"G\",\"width\":145},{\"id\":\"3a6bcb7a-0a36-4136-abf0-ab57d21f0212\",\"label\":\"H\",\"width\":145},{\"id\":\"f8120963-14d8-403f-96e1-cff4bf317333\",\"label\":\"I\",\"width\":145},{\"id\":\"6cac0689-f5e6-4342-a5c9-897e8aaa887e\",\"label\":\"J\",\"width\":145},{\"id\":\"c51afb12-08f7-4f05-8be8-1c1c3048a1a0\",\"label\":\"K\",\"width\":145},{\"id\":\"63b1a437-f157-499e-b845-d074041388df\",\"label\":\"L\",\"width\":145},{\"id\":\"b2ec0dc3-689d-44cc-8145-5664f5d18f73\",\"label\":\"M\",\"width\":145},{\"id\":\"9608b57a-ebaa-4b9f-afc8-9eb5e471d83b\",\"label\":\"N\",\"width\":145},{\"id\":\"80d84e70-d5a5-4ddc-a19c-f33406e16259\",\"label\":\"O\",\"width\":145},{\"id\":\"c8ae7c4a-8b26-46b2-ab28-b2951c8e5037\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"b0e1fb58-0cd6-4609-965c-99a287df6012\"},{\"id\":\"953cfbfb-f539-48da-a7f4-1d1dc204970c\"},{\"id\":\"26d5d478-1129-4f66-992f-957bc6538834\"},{\"id\":\"ff9bceb8-ee72-47fa-99d7-7379ccb0d67e\"},{\"id\":\"4bbbcb85-9799-4c01-a192-1c74b116c159\"},{\"id\":\"d48c0f6c-868d-4e55-ac09-cd3d5d388205\"},{\"id\":\"7a51ba9a-c416-415a-bee0-1eb4f27ea468\"},{\"id\":\"9ba60f94-d508-4be7-80ac-271ea687c7db\"},{\"id\":\"108de07d-2883-4ec9-b5f9-8bdc1ff93372\"},{\"id\":\"19aa8e2f-e9ea-4fdf-9a79-120a08eedad8\"},{\"id\":\"26ddb822-d5c4-415f-a664-9d0e7af49b85\"},{\"id\":\"6b9eebc3-3519-4752-acba-2a57be878354\"},{\"id\":\"7d04abb1-ec53-4fe9-84aa-c603d253b453\"},{\"id\":\"f828bc6b-44b0-4eb8-9c5b-26306a348ce2\"},{\"id\":\"634ebda2-f59c-4fa7-bc75-f4c783020bca\"},{\"id\":\"1f40208c-4440-4773-aaed-71e81d9c78d1\"},{\"id\":\"98f2d33f-12ff-4d6f-8b7d-26c5017e038f\"},{\"id\":\"c0a4e4a4-a5af-4138-97ea-94952f8d91b8\"},{\"id\":\"8b60c53e-938b-49ad-96f6-d238a31e7060\"},{\"id\":\"e7bdda95-2601-413f-961f-dcf6053cd2f1\"},{\"id\":\"6206cd24-a9d2-4d8a-b666-dc1dbb1838cc\"},{\"id\":\"6097ca79-bf29-4196-acef-ceb9be591de4\"},{\"id\":\"d93f7b66-35da-4804-95c9-0f7b8a4e3ec8\"},{\"id\":\"f343a28b-d611-47e1-a107-bb0a4d0f4ee6\"},{\"id\":\"88991173-c977-4bd0-976a-4eb444e423ca\"},{\"id\":\"45bf22cf-31bb-4b3d-8ad5-1ca2aae6811e\"},{\"id\":\"81444346-5c93-4924-8a7d-8469a1bac3ae\"},{\"id\":\"5fbb32ac-ecd8-4b94-b544-c2d4b21a9ae1\"},{\"id\":\"54df8917-62d6-4299-8a7e-0f44b45a7904\"},{\"id\":\"0cbc65b2-8285-44b5-af7e-e0de7bc6ad54\"},{\"id\":\"f0b6e1d2-3887-4d49-8819-4e22c58a87c3\"},{\"id\":\"c285b91a-a912-46ae-b159-a1078fa66271\"},{\"id\":\"7bd8a685-3b5a-40c3-8193-02a914d3033b\"},{\"id\":\"4dd00d2e-0da2-4ff7-8b87-dd5d7203f4f6\"},{\"id\":\"e3aebd8f-2c4f-4bfa-8a19-8eb886e80ef3\"},{\"id\":\"48b10e97-284d-4c80-ae0b-78862218c32f\"},{\"id\":\"a321abab-743e-441e-936c-634578096eaa\"},{\"id\":\"0793fa96-cc59-4974-b937-0e97fbb0ba4f\"},{\"id\":\"5b0dfc1b-82b2-4640-8323-18c933b2fe42\"},{\"id\":\"03f027c0-2227-4568-8eaa-231c1cba9f04\"},{\"id\":\"b66d6594-80c6-4aeb-8694-9032d9b98a2c\"},{\"id\":\"8ccb8ca7-8e87-422b-a2b3-24c1d87610ca\"},{\"id\":\"268b695a-dc56-4f06-9b86-36f8e5cf96fc\"},{\"id\":\"08a2e275-3ffb-46d0-bba7-26ca5f664bd4\"},{\"id\":\"bf8681ee-684f-4723-9036-07f61ddd747d\"},{\"id\":\"22549f01-da35-46cc-97df-19bed3339948\"},{\"id\":\"c33c1a76-f71d-4b6f-8ef3-b3a790027ab6\"},{\"id\":\"46714569-6b7d-4599-a377-a12784281868\"},{\"id\":\"8188319f-068e-4623-9997-7f50aeaa344d\"},{\"id\":\"9b08c575-d358-41a3-9a0e-81064bf8c2bd\"},{\"id\":\"0e1c3633-b169-40dc-8f9a-01024f4cb395\"},{\"id\":\"f2b27ebc-e710-4b69-adb3-2b300ac72107\"},{\"id\":\"30f2e60d-da94-42bf-aa39-37354e46a2b3\"},{\"id\":\"8591ac27-9ea1-4cc7-9f3f-80117355dd25\"},{\"id\":\"0ec35eb2-091c-4882-824d-bb092ac57d9f\"},{\"id\":\"2fd86f44-399b-434a-b282-f58b3e696a7e\"},{\"id\":\"6a80a512-63d8-46de-bbb5-ea2d4da3dfa9\"},{\"id\":\"14a5cd1b-001a-4630-ae28-01f1fdcbd913\"},{\"id\":\"79041e82-956a-4184-b66e-9f2f439abd69\"},{\"id\":\"b2f42dda-6748-41bd-842f-9179c9d12fd9\"},{\"id\":\"1faec1c2-8756-4929-be2e-15c2ccd8e697\"},{\"id\":\"1ceecb38-1681-4322-ba99-fadcb25a17ab\"},{\"id\":\"e5a4cb33-2375-43d2-9a2b-3cde1674095b\"},{\"id\":\"5a02158d-e900-4bb3-ba35-726df37f62e4\"},{\"id\":\"669826b7-e6a5-47c2-9ad8-b3eef9774221\"},{\"id\":\"ed0a1c8c-ba44-431e-8750-2c2b7b1a94e2\"},{\"id\":\"aa2f6b40-9bd9-46fc-96df-d429c4bd3191\"},{\"id\":\"546bedca-9f24-40d9-a085-96871d52c2a2\"},{\"id\":\"fba4bee0-00ef-4a07-b3da-651a937f1079\"},{\"id\":\"75b53c7c-80a1-4460-a44d-d7b5021e2573\"},{\"id\":\"6664e3dc-3397-4b71-a972-8d4411c6f81c\"},{\"id\":\"79fc6677-b47e-4a14-a7ad-916d4bba5111\"},{\"id\":\"f911bf86-bad9-4971-b6ce-bf4e43f904c8\"},{\"id\":\"34fe02d1-3b5f-4fb4-b6fb-1cc536a63ce4\"},{\"id\":\"63213795-f7be-43ec-a46a-1e2b3bfa8b24\"},{\"id\":\"e7b9c244-38d9-4cdf-9dfd-0763a8d381e0\"},{\"id\":\"5bd480ce-c829-474f-90e7-d715f2a86cd0\"},{\"id\":\"3989e824-6880-44ad-a4f5-2b41ba873a52\"},{\"id\":\"b52fdcad-3edc-4bc6-b852-5a9f481c18ad\"},{\"id\":\"7ad89e21-51a0-4e23-9f1a-79afc4895ddb\"},{\"id\":\"05d9cd55-de5f-4614-a276-53cce8dc0bc7\"},{\"id\":\"62c5d876-03e4-4e57-9bad-84ba08fa041f\"},{\"id\":\"48adb17d-508d-45c4-9568-85c1dc0c74b6\"},{\"id\":\"d67fe7a5-3d65-43e1-b55d-649f3f36fd02\"},{\"id\":\"2fdc7701-15f2-479b-9c75-21923ed49cc9\"},{\"id\":\"83ef7331-8ddf-4717-9a73-6f3365015037\"},{\"id\":\"b110dc18-bfd1-4d0a-800c-cdb53e49f78e\"},{\"id\":\"a173b1e2-d551-41d5-8fc5-b6a10ec8e10c\"},{\"id\":\"3a8acf66-9209-403a-ac2a-16ca1cfc583b\"},{\"id\":\"b684ff46-df7c-47e0-922c-5081c5fd1b67\"},{\"id\":\"aab29d55-b41c-4a93-bd25-c988fb1d9ef8\"},{\"id\":\"49c6361f-939f-48cd-9df8-4004a26e08bc\"},{\"id\":\"2004460a-2d68-4e96-ad5c-aecab16454f2\"},{\"id\":\"74187f92-8e76-438a-b8c4-743b96d6f18c\"},{\"id\":\"ef53d77a-d750-4e91-a1bd-6abfcb0c5cd9\"},{\"id\":\"6d8b65a6-5ff7-4015-bf1d-c3c3256f8484\"},{\"id\":\"b53f8397-51ad-43dc-8237-405171f0554c\"},{\"id\":\"baf83bce-1aa6-4504-bee8-63aa9900a0cb\"},{\"id\":\"2f03e1f6-33ed-4689-82cb-75db0ea4ed97\"},{\"id\":\"5adf0f10-c66f-47fb-b57e-4417d8c7c386\"}],\"cells\":{\"b0e1fb58-0cd6-4609-965c-99a287df6012:85e8fb43-507a-4ba0-895f-b348dd2b7b05\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"26d5d478-1129-4f66-992f-957bc6538834:85e8fb43-507a-4ba0-895f-b348dd2b7b05\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"4bbbcb85-9799-4c01-a192-1c74b116c159:85e8fb43-507a-4ba0-895f-b348dd2b7b05\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"81f6158c-ca35-4dc3-98f5-572eb791e5ed\",\"columns\":[\"53af622a-5644-4e9e-ae90-c00428326ac3\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"58deb726-feb9-4d1d-92d1-9de90ae2f7e8\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"6bbd06e0-838e-4dbd-a804-449322c9ba0d\",\"label\":\"A\",\"width\":145},{\"id\":\"000bd87e-7945-4e82-a67f-819445e30415\",\"label\":\"B\",\"width\":145},{\"id\":\"5756306c-5691-4d86-92b3-f9e186c6251a\",\"label\":\"C\",\"width\":145},{\"id\":\"c0e32fd6-01a7-4c32-bc63-4798f9b4185b\",\"label\":\"D\",\"width\":145},{\"id\":\"79282b61-d552-4ae8-a23b-5d04e72020e2\",\"label\":\"E\",\"width\":145},{\"id\":\"740b6091-5642-4187-bc21-dc97de1b839f\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"f4735dbf-5629-411c-9de7-32725f082541\"},{\"id\":\"85a2f20a-7bae-4c69-812e-e9e2ceb2347f\"},{\"id\":\"105ec807-74cb-49fc-8467-01eb3febe4c1\"},{\"id\":\"14546d85-83be-4a39-a3c7-9668d5633c93\"},{\"id\":\"01376bb1-d4cd-42fe-932f-2a1d0cdd2ac8\"},{\"id\":\"50d0e0ac-676b-4890-8954-f960fe7f851c\"},{\"id\":\"89728b57-6209-42de-8260-24ab0c5ec961\"},{\"id\":\"522f285c-e5dd-4471-89a7-ab4049ed0c5d\"},{\"id\":\"865ca488-a11a-45bd-a59a-6929b6e8c442\"},{\"id\":\"c8f8c521-2fb9-442d-bbed-47a386be1fa5\"},{\"id\":\"b4879b07-6ffa-49ac-a1f8-838bf02ce231\"},{\"id\":\"8574406f-81a7-4b67-93b8-0782ee5a0338\"},{\"id\":\"feb8aa91-f27c-44bb-b036-996eb8acacee\"},{\"id\":\"a7ec680f-1a14-48c4-b439-a990372d4c6f\"},{\"id\":\"667503f7-43b7-4a27-845e-1fb82c0580b4\"},{\"id\":\"73585a48-ae35-4b22-b071-a34b83a6fca0\"},{\"id\":\"75395b30-dc29-4578-be55-0215a3e32aea\"},{\"id\":\"655fe2f5-3916-4687-83b6-3160d1812217\"},{\"id\":\"69a41c0b-0154-40ad-8603-3a8c3bc3252c\"},{\"id\":\"b7360418-cc0d-4290-804c-2bee6c9aca9c\"}],\"cells\":{\"f4735dbf-5629-411c-9de7-32725f082541:6bbd06e0-838e-4dbd-a804-449322c9ba0d\":{\"value\":\"Unit\"},\"f4735dbf-5629-411c-9de7-32725f082541:000bd87e-7945-4e82-a67f-819445e30415\":{\"value\":\"Grams\"},\"85a2f20a-7bae-4c69-812e-e9e2ceb2347f:6bbd06e0-838e-4dbd-a804-449322c9ba0d\":{\"value\":\"g\"},\"85a2f20a-7bae-4c69-812e-e9e2ceb2347f:000bd87e-7945-4e82-a67f-819445e30415\":{\"value\":1},\"105ec807-74cb-49fc-8467-01eb3febe4c1:6bbd06e0-838e-4dbd-a804-449322c9ba0d\":{\"value\":\"tbsp\"},\"105ec807-74cb-49fc-8467-01eb3febe4c1:000bd87e-7945-4e82-a67f-819445e30415\":{\"value\":14},\"14546d85-83be-4a39-a3c7-9668d5633c93:6bbd06e0-838e-4dbd-a804-449322c9ba0d\":{\"value\":\"cup\"},\"14546d85-83be-4a39-a3c7-9668d5633c93:000bd87e-7945-4e82-a67f-819445e30415\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"3a2397b0-7061-4380-81fe-c3334fae2dab\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"6364288e-e686-480e-bf85-7c87bc68e7b2\",\"label\":\"A\",\"width\":145},{\"id\":\"d441e9ef-181d-4cea-a542-346bdbd467af\",\"label\":\"B\",\"width\":145},{\"id\":\"9e6c026b-ae67-403b-8875-5e72c7603282\",\"label\":\"C\",\"width\":145},{\"id\":\"50b00a96-882f-4ffb-8f25-0991f6526c51\",\"label\":\"D\",\"width\":145},{\"id\":\"2355a6be-bfc7-42af-8941-8c12093f1331\",\"label\":\"E\",\"width\":145},{\"id\":\"e140d33f-d3f5-41aa-aecc-5c9014c3e955\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"06c0d6af-4724-4e7f-a033-ca6385d28f1b\"},{\"id\":\"a73c69b6-e790-48f9-900a-ee0a9bb4fe1e\"},{\"id\":\"0d12a624-2838-45a5-a1ea-a68d1acb707d\"},{\"id\":\"0d823a59-3db4-41be-87f4-5adf4341b7d2\"},{\"id\":\"48739f4b-c34b-48b7-ae80-8c69c9c98d76\"},{\"id\":\"882ca9a6-ab5b-4327-add5-2282646b6381\"},{\"id\":\"8e5c40d8-76fd-4a14-9f4e-a9e91caaeae0\"},{\"id\":\"84f9d0e4-fd75-4b44-b442-ad77a9ffb6c1\"},{\"id\":\"a2392f50-f9dd-4c95-aa03-7549187b1b13\"},{\"id\":\"53604168-c59e-42d8-9b27-4be3e57dc5dd\"},{\"id\":\"e9921762-86a6-4b1f-8291-3d7f6893c7e5\"},{\"id\":\"ce5f4b04-73ed-40cb-b89d-924e564fef0a\"},{\"id\":\"d41f9372-e91a-4370-81d5-2d9abb2cd593\"},{\"id\":\"8de0e6a3-c23e-4de5-8a5e-07378c88d0b8\"},{\"id\":\"9606161c-b071-43e2-ad55-3668be745007\"},{\"id\":\"c3b7b55a-5063-470a-b5d6-136091deb291\"},{\"id\":\"1ce14b5d-82c8-4505-9b02-7f693ffa4572\"},{\"id\":\"8be6aa99-4205-490e-9990-376b3ba9523a\"},{\"id\":\"cba993c4-11f9-47bd-ac79-19531e00deeb\"},{\"id\":\"af18b7f6-e402-4e64-bed8-130e7dad1cb7\"}],\"cells\":{\"06c0d6af-4724-4e7f-a033-ca6385d28f1b:6364288e-e686-480e-bf85-7c87bc68e7b2\":{\"value\":\"Group\"},\"06c0d6af-4724-4e7f-a033-ca6385d28f1b:d441e9ef-181d-4cea-a542-346bdbd467af\":{\"value\":\"Example\"},\"a73c69b6-e790-48f9-900a-ee0a9bb4fe1e:6364288e-e686-480e-bf85-7c87bc68e7b2\":{\"value\":\"Grains\"},\"a73c69b6-e790-48f9-900a-ee0a9bb4fe1e:d441e9ef-181d-4cea-a542-346bdbd467af\":{\"value\":\"Rolled oats\"},\"0d12a624-2838-45a5-a1ea-a68d1acb707d:6364288e-e686-480e-bf85-7c87bc68e7b2\":{\"value\":\"Protein\"},\"0d12a624-2838-45a5-a1ea-a68d1acb707d:d441e9ef-181d-4cea-a542-346bdbd467af\":{\"value\":\"Tofu\"},\"0d823a59-3db4-41be-87f4-5adf4341b7d2:6364288e-e686-480e-bf85-7c87bc68e7b2\":{\"value\":\"Vegetables\"},\"0d823a59-3db4-41be-87f4-5adf4341b7d2:d441e9ef-181d-4cea-a542-346bdbd467af\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"75998fdc-3443-4174-af81-a1d1b681d207\",\"name\":\"Ingredients\",\"sheet\":\"97082178-bfd9-4a98-b66a-4ee201bc338e\",\"header\":\"dcc64688-978e-4e67-bcd8-396af4a37f05\",\"columns\":[{\"id\":\"5176f3ab-8fdb-40ad-b32e-a6c05961d17c\",\"name\":\"Ingredient\",\"column\":\"7a6443ed-d4be-4b08-b6a5-456286346d01\"},{\"id\":\"b2a7a43b-edfc-44b1-baaf-8d16b26eb3eb\",\"name\":\"Serving (g)\",\"column\":\"624ea57b-4119-4268-978a-44740c9a08a3\"},{\"id\":\"de6c8c3e-0307-464a-9c79-9596b3fb064f\",\"name\":\"Calories (kcal)\",\"column\":\"6144d952-36eb-48c0-9cc8-d81e0975046a\"},{\"id\":\"ad0baa94-b5ab-445b-954a-d0d010ecde7c\",\"name\":\"Protein (g)\",\"column\":\"23169d0b-42a1-478c-ad8a-acb219d32325\"},{\"id\":\"c55cf5c0-5b00-4edf-b8bb-a22b5e67acda\",\"name\":\"Conversion Unit\",\"column\":\"5fad4f30-6682-485f-af1c-6a043e2f04c3\"},{\"id\":\"8dddd96d-27fe-4ab5-ba89-f0415da51bf5\",\"name\":\"Calories per g\",\"column\":\"e8091d02-54c2-4a98-be95-7551e2e216bc\"}],\"rows\":[\"d6880568-88e7-4240-a023-3ce5a3a4030c\",\"30f57e14-3ccf-4677-bfaa-17d93727fab5\",\"3749d51a-b86b-4235-abf5-1eddb92e2209\",\"6e3b02b2-8f78-42ff-8b14-634f4eb0c6e7\",\"be39ed74-3f94-413e-ab6c-f32d477aac15\",\"6bb0f286-79a0-4ff2-83a7-a65c29d83a4d\",\"38df9c60-0ff3-49d2-8f5d-433887a69498\",\"ccf63c9f-9773-461e-b173-e0bba17ac1f6\",\"71c132cf-74f6-4510-9651-2322d7e615f6\",\"4e8f4f3e-0fa9-4969-be75-14bd694ea65a\",\"14979610-57d2-4c0f-9eea-729068745efb\",\"6563f050-c2bc-43e1-8276-3e4341fe4c3d\",\"1e21122d-3d8d-4916-9f12-b450ddd79b4e\",\"c20dc86f-9f14-413e-af91-9e089b2d69fc\",\"a5540b06-ddb7-49c7-aa17-9d070ffcdfe2\"]},{\"id\":\"25a2af14-e07b-489d-948c-df6926a6bb0e\",\"name\":\"Meals\",\"sheet\":\"9299649f-329e-4bf4-9632-fb96af3bd511\",\"header\":\"8484982c-b040-4ea4-bb16-e797a560cdbe\",\"columns\":[{\"id\":\"7be7f8fb-4145-4331-b49c-4228c09a1a61\",\"name\":\"Meal\",\"column\":\"869a67fd-98d7-460d-b342-4b96e05c5528\"},{\"id\":\"b71e2880-c721-421d-8c92-b9697d67f416\",\"name\":\"Ingredient\",\"column\":\"36aae49b-0990-4569-b504-36a271a11795\"},{\"id\":\"bd86df45-0e0a-4d3f-b3c7-a0b01c7bba91\",\"name\":\"Amount (g)\",\"column\":\"41f38fab-8a82-423d-a3b1-e4f34910e431\"},{\"id\":\"6c6df1ac-fc8e-4001-a4d1-666f26876ef5\",\"name\":\"Calories\",\"column\":\"5ea4fde8-6ffc-41c1-bfa7-91271ea21c1e\"},{\"id\":\"bd198903-cd94-41e1-ab59-d668602cf654\",\"name\":\"Notes\",\"column\":\"dddfb5d6-d0ff-4288-a0ba-4603dd5c16ee\"}],\"rows\":[\"14074b75-83ab-4125-90f3-0239906a99dc\",\"997d198d-cc9a-45de-a7f2-9569c347887b\",\"0af4bbb6-5664-4a3f-912b-514b914f80c1\",\"26abc631-013d-420d-8786-4bd5127fa15d\",\"9407f96a-f6ac-435a-aa6c-3b019960d35a\",\"8a166fcd-5533-4a82-9081-28e373f90a0e\"]},{\"id\":\"079f80d5-cf6f-4993-99a4-fe8dcbf2af3a\",\"name\":\"Master\",\"sheet\":\"1effff91-fcf0-4546-9577-e0deb2cfd100\",\"header\":\"6d2950e4-1472-4498-af54-573d6377adcd\",\"columns\":[{\"id\":\"a77c179f-f444-4954-87ff-7bde554c3bac\",\"name\":\"Date\",\"column\":\"4cf8c9c4-3cc2-4eac-ab99-32d3356510ad\"},{\"id\":\"6014b178-aaf6-4f99-8133-6634490bf062\",\"name\":\"Food\",\"column\":\"e73656be-5be7-4280-b09e-c3f98bc6cde5\"},{\"id\":\"0534ff36-eb6e-4bbf-9d45-d419abf15f58\",\"name\":\"Amount (g)\",\"column\":\"a513da15-f521-4e3e-a90e-4ad44f28b391\"},{\"id\":\"5aa3439d-2017-4c78-afe7-63b18d82efa1\",\"name\":\"Calories\",\"column\":\"e3098e2c-1acd-4f1e-a4d5-41ad8ff53542\"},{\"id\":\"a141eafd-da60-4061-a368-d920a3fd36f9\",\"name\":\"Protein (g)\",\"column\":\"b2e30624-07ba-4858-9563-a4944243556a\"},{\"id\":\"a1caa9cc-67ae-4452-8f27-9c608b7376cf\",\"name\":\"Notes\",\"column\":\"1fcdfeef-3ce7-4482-9d5c-dab8f4d02410\"}],\"rows\":[\"5ca3843c-48a4-4606-9801-4700de9b7dde\",\"5d3c89d1-519e-4d49-9178-ed0422831b60\",\"b4d04ed0-6990-4cad-b747-109290849190\",\"f34b6e2a-3ab1-4d31-86b0-5d22036d9e07\"]},{\"id\":\"ed742c78-5eed-4ee5-b5e9-1ecf23ccb87d\",\"name\":\"Units\",\"sheet\":\"58deb726-feb9-4d1d-92d1-9de90ae2f7e8\",\"header\":\"f4735dbf-5629-411c-9de7-32725f082541\",\"columns\":[{\"id\":\"3c2b6ba9-5cda-422d-9424-aa119a40f182\",\"name\":\"Unit\",\"column\":\"6bbd06e0-838e-4dbd-a804-449322c9ba0d\"},{\"id\":\"2dc47465-238a-4d67-99f9-7811a37e2515\",\"name\":\"Grams\",\"column\":\"000bd87e-7945-4e82-a67f-819445e30415\"}],\"rows\":[\"85a2f20a-7bae-4c69-812e-e9e2ceb2347f\",\"105ec807-74cb-49fc-8467-01eb3febe4c1\",\"14546d85-83be-4a39-a3c7-9668d5633c93\"]},{\"id\":\"00e72931-d0ab-4eb7-ac88-98cae14b9f17\",\"name\":\"FoodGroups\",\"sheet\":\"3a2397b0-7061-4380-81fe-c3334fae2dab\",\"header\":\"06c0d6af-4724-4e7f-a033-ca6385d28f1b\",\"columns\":[{\"id\":\"6923fad6-659c-4e4f-9ef3-9a101ce1d0fd\",\"name\":\"Group\",\"column\":\"6364288e-e686-480e-bf85-7c87bc68e7b2\"},{\"id\":\"e73b5efd-d6bc-47f4-8527-4d5b070fbd88\",\"name\":\"Example\",\"column\":\"d441e9ef-181d-4cea-a542-346bdbd467af\"}],\"rows\":[\"a73c69b6-e790-48f9-900a-ee0a9bb4fe1e\",\"0d12a624-2838-45a5-a1ea-a68d1acb707d\",\"0d823a59-3db4-41be-87f4-5adf4341b7d2\"]}],\"names\":[],\"pickerSources\":{},\"tableActivity\":{\"75998fdc-3443-4174-af81-a1d1b681d207\":{\"visits\":1}}}"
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
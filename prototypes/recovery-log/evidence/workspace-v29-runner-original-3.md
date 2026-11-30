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

Expected: "{\"schema\":1,\"id\":\"fb76a12b-d9dc-475f-a42b-6709984d67cb\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"52c2c0b1-f8f3-4746-819a-0acac4db2f3b\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"04d99826-fcc0-4241-bf70-29f79e67d959\",\"label\":\"A\",\"width\":145},{\"id\":\"acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\",\"label\":\"B\",\"width\":145},{\"id\":\"7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\",\"label\":\"C\",\"width\":145},{\"id\":\"337032c6-ab7b-47f2-814f-789ce350841e\",\"label\":\"D\",\"width\":145},{\"id\":\"16a1a68c-0c67-4573-9040-d062fc009b4b\",\"label\":\"E\",\"width\":145},{\"id\":\"83827a0d-a076-4026-940b-3d9903034f2f\",\"label\":\"F\",\"width\":145},{\"id\":\"e1eac22e-8214-4ca5-9b2a-5fa4285a4b08\",\"label\":\"G\",\"width\":145},{\"id\":\"1952af43-4dd2-44e3-a189-0b39e5d73b03\",\"label\":\"H\",\"width\":145},{\"id\":\"bb296a4e-7227-4c90-be3a-f13c5179c66b\",\"label\":\"I\",\"width\":145},{\"id\":\"225761e2-15f6-4379-b90f-daaaea81d176\",\"label\":\"J\",\"width\":145},{\"id\":\"ef2634ce-3811-4362-a9b9-48485f2bb9fb\",\"label\":\"K\",\"width\":145},{\"id\":\"08eba6a0-8651-4886-847e-1ec045c8eef5\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"850d1a94-a0a4-4c19-bb5d-960ff483059e\"},{\"id\":\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1\"},{\"id\":\"3e7cbd07-2332-4340-b49e-16ef51e53a16\"},{\"id\":\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92\"},{\"id\":\"80d1d3b6-cd82-4294-9db5-a215bafd0993\"},{\"id\":\"fb1d4dfc-6577-481a-9936-a738dfa75b12\"},{\"id\":\"0108ce13-04e8-4cd6-8706-1c31f621eda0\"},{\"id\":\"5796589b-c2dd-4a49-b130-be70eb616743\"},{\"id\":\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27\"},{\"id\":\"9ae5472c-073c-4869-bf12-176a7d17cd0c\"},{\"id\":\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96\"},{\"id\":\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c\"},{\"id\":\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e\"},{\"id\":\"55613d43-7b30-48b0-b203-6cf0e72a1b21\"},{\"id\":\"45077d13-cdf5-4692-9748-161de02dad1b\"},{\"id\":\"21adec61-6536-4ef5-94fd-1ceebbc5cda9\"},{\"id\":\"7058e134-ee1e-4bfd-a9ef-82c137a24063\"},{\"id\":\"98a39fed-ded9-4929-afe2-44995409e442\"},{\"id\":\"c8bc0902-817f-4c99-98c6-03e8f773569a\"},{\"id\":\"8f2aec23-e3f4-46dd-ba5e-229356266ff8\"},{\"id\":\"22ee9b45-4a85-40a3-a607-95cc4104ee5d\"},{\"id\":\"c72e4525-d18d-419b-83c3-2716802798c8\"},{\"id\":\"fadf691f-1086-4828-9327-4c52b6b04f0a\"},{\"id\":\"37bdb7b4-5120-4022-b13e-dd9e2eb3c678\"},{\"id\":\"e834622b-15e6-40c6-b691-6f3eab3ec4ce\"},{\"id\":\"aa3c40f1-dfb6-428d-857f-32da74bb0eef\"},{\"id\":\"f29d3ff0-0619-4c63-88a5-28f21933d7a0\"},{\"id\":\"0c5f6c90-ab83-4b43-9172-6508c795b827\"},{\"id\":\"28588151-82bb-4589-8d6f-821a4f9c7329\"},{\"id\":\"16f4a4de-e1b1-4077-9f1e-ff223732188a\"},{\"id\":\"e8fa343a-7642-4e48-bafd-9de0282e2b6b\"},{\"id\":\"11a3039f-6965-4012-8e0d-745d9f5bb7cb\"},{\"id\":\"f5e0a8b3-edc1-4f3a-a930-aeea55f6fc73\"},{\"id\":\"7d5b10b8-5c4d-4105-af6e-1a852b60aa9a\"},{\"id\":\"a474b67b-fd52-4bbf-9be5-de4d6d856063\"},{\"id\":\"d1614792-58df-4f19-b6fc-04e7c8bed270\"},{\"id\":\"0042538e-3724-4ac1-b44c-cea029c9f717\"},{\"id\":\"897f66ce-2357-436a-b3fa-78bffaf1f2b9\"},{\"id\":\"e78b5fc3-453d-43e3-8f5c-099a9ad23c75\"},{\"id\":\"fabcce25-64b7-43ac-8dcc-ac30568450a2\"},{\"id\":\"4c43211a-d840-42cf-a45f-e3b28be7dafc\"},{\"id\":\"080fee43-eaf6-47c8-bec2-6ba2156ac2c8\"},{\"id\":\"ca8c9f95-4869-4cd2-b7ae-804809322571\"},{\"id\":\"d40c1ccb-25b6-40d6-86c6-67a5431e3019\"},{\"id\":\"10c5a4a9-70a0-4d1f-b654-9c5730d0d562\"},{\"id\":\"6131866b-50f8-412d-a61a-2f9665b32cf1\"},{\"id\":\"ef31bd5f-add2-4901-b87e-27b0cea3b5fe\"},{\"id\":\"e2c89c0a-b052-4b16-93a3-a28765f7d439\"},{\"id\":\"06f66665-de34-4f33-92a4-f5bf66fb0fda\"},{\"id\":\"760c2651-9aa9-439c-b30d-1d1dd276c002\"},{\"id\":\"8126e258-710a-471c-b4ce-4bdfac915705\"},{\"id\":\"a60718cd-1931-428a-9fb9-10d29ea1ac75\"},{\"id\":\"a4f9897c-6ea7-4c53-9c5e-c744d09ca97f\"},{\"id\":\"3c8f50c3-8627-400f-9383-4f77439b1a58\"},{\"id\":\"55c33706-bbf4-4ba7-8409-6afe5b53fdc3\"},{\"id\":\"644a27c9-00ac-4be4-8cc7-4392f550ab16\"},{\"id\":\"51f261d3-3b6d-4ddb-af3f-033bb4431bd8\"},{\"id\":\"2e886f1f-f3b7-4942-8a34-5ad41dfbf35a\"},{\"id\":\"78029ec8-284c-45cd-bebc-d2b9b4c9a2e2\"},{\"id\":\"95d33cc2-d116-4561-80d1-0510b541538f\"},{\"id\":\"d00f80ff-da09-4c77-925a-c9ee266dd443\"},{\"id\":\"6c90f142-297e-40e1-ba9a-5cc469ed906b\"},{\"id\":\"8346ac49-f0da-4629-a53d-acf275a107f9\"},{\"id\":\"b14372c7-b453-4827-bc0e-4b1b96257ae0\"},{\"id\":\"40c17a21-f8e4-4a4c-9fcc-3336ac6e0b85\"},{\"id\":\"ee94c847-11a8-4c40-88bf-f5f3ad76e627\"},{\"id\":\"558c634b-3fa8-401a-b320-ca012056e951\"},{\"id\":\"5e160aca-7dc2-4c4a-9add-371f79fc00f2\"},{\"id\":\"54a4319c-b951-4bde-918c-1d1a491f0469\"},{\"id\":\"9718b63f-4dd8-43a2-a52a-de067e7c4742\"},{\"id\":\"c029d148-8f6f-42cb-a2ec-a230e36bbce6\"},{\"id\":\"22f98153-0bad-452b-9f90-bda6f9830af3\"},{\"id\":\"fa727ca3-9d02-4cc8-b6af-359298b770ad\"},{\"id\":\"d6002e9d-c493-42f1-93ab-466453659bb6\"},{\"id\":\"bc1de187-769b-4e02-badc-83b08dafd19a\"},{\"id\":\"d12cb36b-5ffb-4171-a819-49d722dfcb3e\"},{\"id\":\"de3f57d0-3fbb-4de1-825f-b5adc5e63529\"},{\"id\":\"13ed6f08-73cc-4fcb-9e9c-e1b7e8f2c4fa\"},{\"id\":\"f6763f4d-0da7-4076-a62c-03d304bdff25\"},{\"id\":\"bc0c9039-0e5f-45f4-b899-398d320896e8\"}],\"cells\":{\"850d1a94-a0a4-4c19-bb5d-960ff483059e:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Ingredient\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":\"Serving (g)\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":\"Calories (kcal)\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":\"Protein (g)\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"Conversion Unit\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:83827a0d-a076-4026-940b-3d9903034f2f\":{\"value\":\"Calories per g\"},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Rolled oats\"},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":40},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":150},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":5},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"cup\"},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Greek yogurt\"},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":170},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":100},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":17},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"tub\"},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Blueberries\"},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":57},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":0.7},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Red lentils\"},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":116},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":9},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Brown rice\"},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":123},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":2.7},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Chickpeas\"},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":164},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":8.9},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"5796589b-c2dd-4a49-b130-be70eb616743:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Baby spinach\"},\"5796589b-c2dd-4a49-b130-be70eb616743:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":30},\"5796589b-c2dd-4a49-b130-be70eb616743:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":7},\"5796589b-c2dd-4a49-b130-be70eb616743:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":0.9},\"5796589b-c2dd-4a49-b130-be70eb616743:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"cup\"},\"5796589b-c2dd-4a49-b130-be70eb616743:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Salmon\"},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":208},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":20},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Avocado\"},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":160},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":2},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Olive oil\"},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":14},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":119},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":0},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"tbsp\"},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Egg\"},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":50},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":72},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":6.3},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"each\"},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Tofu\"},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":144},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":17},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"35f5b082-6b1d-4070-bb6e-2077ba277ce5\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"eecd735a-5b37-4cbe-ade6-7947b02f966e\",\"label\":\"A\",\"width\":145},{\"id\":\"6f9f831a-fcd9-4954-974c-d00865289dda\",\"label\":\"B\",\"width\":145},{\"id\":\"3b675172-ec21-4cba-8668-7ae170621830\",\"label\":\"C\",\"width\":145},{\"id\":\"25745482-d0ec-41b4-a66d-ac3dfae96af3\",\"label\":\"D\",\"width\":145},{\"id\":\"138626b2-40e1-4f98-b0c5-7d28c3846769\",\"label\":\"E\",\"width\":145},{\"id\":\"a60a5468-75b6-4595-ba29-cd4256066c78\",\"label\":\"F\",\"width\":145},{\"id\":\"60e58d91-4452-45c4-bf4a-8f22f003cf1c\",\"label\":\"G\",\"width\":145},{\"id\":\"5bf3f095-633d-485f-802b-b248bb933067\",\"label\":\"H\",\"width\":145},{\"id\":\"c443b2b2-a031-4e16-b6eb-1bd3d997d47c\",\"label\":\"I\",\"width\":145},{\"id\":\"a89f0aa3-1742-4299-8750-ae63a80768df\",\"label\":\"J\",\"width\":145},{\"id\":\"c0b391ae-dbeb-4353-8cc3-716959c86635\",\"label\":\"K\",\"width\":145},{\"id\":\"e1ab9e95-f7fb-49cc-ac24-f54107979ad9\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"c1738485-35d4-4860-ba12-f516b2bf0c42\"},{\"id\":\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358\"},{\"id\":\"170cffe1-974d-477c-9f2d-112fdb101a6e\"},{\"id\":\"32e195f2-fdde-4e54-82d3-54ccf5b084ef\"},{\"id\":\"6c3de42d-ab40-4453-9913-443341e7d5dd\"},{\"id\":\"670dd781-cfe8-4a66-8fc6-9c317ac305b8\"},{\"id\":\"b975da70-df79-4997-9f30-e745932521f9\"},{\"id\":\"4e2ea7dd-a5d0-4a6c-b1f8-ab29008f5119\"},{\"id\":\"3e5c2435-e464-4fad-b57d-51056608c359\"},{\"id\":\"f3cae9e5-5df9-489a-a11c-05e79091eb21\"},{\"id\":\"3df0c8ad-86b9-4a69-8b55-14a5db9c8fbe\"},{\"id\":\"3ad95178-1cba-4c2e-adfb-03f06bc6f15a\"},{\"id\":\"67ba8148-d349-4fb0-9d41-0e43ca848525\"},{\"id\":\"7a04a282-75f6-47d6-869b-5f1fcb0137a6\"},{\"id\":\"d838945e-a3df-47bd-b725-f2d493df44ed\"},{\"id\":\"c53ef7d2-6e10-4832-8c86-e0c51c717371\"},{\"id\":\"50f8f45c-b103-47a2-b6d5-f7fff321ad20\"},{\"id\":\"22139fd8-54dc-4bca-9a8c-608ddce8da1c\"},{\"id\":\"e2864053-ee04-4933-825c-c7813e5cbd38\"},{\"id\":\"4e617436-482e-428c-a04d-b04758bc7d8a\"},{\"id\":\"5bcd7899-f6f9-4238-a555-5496b627cb62\"},{\"id\":\"e7412929-5bae-4ff3-abb3-a856de59a2e0\"},{\"id\":\"d105bb21-21e6-4cae-b5de-a6fc4de6a039\"},{\"id\":\"9dc99b37-4295-40c7-899f-1664e7cfe05e\"},{\"id\":\"6cd973ad-d160-4b72-9248-94112bfcc7fc\"},{\"id\":\"d230b95c-926a-4d47-96ca-4af3425e5eae\"},{\"id\":\"fa81b383-90b0-43b8-beca-36ae0c0a8771\"},{\"id\":\"f5dd2f2c-554a-4b6e-9a32-2dc13af34dfb\"},{\"id\":\"d74b3035-3e7d-4575-9d05-fd579eae8336\"},{\"id\":\"313ad5ff-a5c6-4fdd-b30b-d73c8e8f7e1b\"},{\"id\":\"8310b321-bffe-4240-a21b-c2e644c56537\"},{\"id\":\"a7f12b1f-0959-4783-9755-9dc792763177\"},{\"id\":\"c27672d7-58c1-4412-8cbf-6a6e38e54f0b\"},{\"id\":\"45e428cd-a7bf-4cd6-98a9-2d26dcf7d41c\"},{\"id\":\"886612ea-8e4b-4f2f-b378-a4a769d7693f\"},{\"id\":\"55a07756-567c-448c-b1a9-5d8457409fa1\"},{\"id\":\"7695c085-c7ce-4995-bc69-807648ffb7ba\"},{\"id\":\"d5232d7a-0fa4-421d-aa6a-82879ebb42b3\"},{\"id\":\"517dba79-1fcd-4dd2-88bf-4578a8188f81\"},{\"id\":\"34862a8b-75ba-4429-933a-31f94b071aa6\"},{\"id\":\"160fe85a-a3b0-4f12-bc5d-9ac340fd5861\"},{\"id\":\"f13a2351-8461-43fc-9c53-35bf1c83ec91\"},{\"id\":\"d356133a-b7cd-43ed-bd86-cffa4d2ff13f\"},{\"id\":\"4ac0bd57-4761-409f-b19a-791e281caece\"},{\"id\":\"a1561147-93a5-4579-b769-1a2911d0087d\"},{\"id\":\"161f9f1e-a0bf-4bfc-8eb8-388fe6898a2c\"},{\"id\":\"a65b552e-8060-4516-901d-b0de95779569\"},{\"id\":\"7c6c7dc9-8abc-49db-9809-c9d8ea74badf\"},{\"id\":\"7582dfe2-f5c9-4a75-a936-d29516ab6939\"},{\"id\":\"9a80ac53-67c0-4dea-89b3-1f1e5760b4ab\"},{\"id\":\"bd9cdbe5-25db-4613-b94e-4c82cf5e3a4d\"},{\"id\":\"cb295c80-1cf2-49ec-ac6b-9e96237d6d58\"},{\"id\":\"e7f25481-0bb9-4964-bb89-5971beb9a9bc\"},{\"id\":\"537e3561-56fe-4c37-8896-0f103d19d167\"},{\"id\":\"84e5718c-539e-4656-9c90-e875b9fbf4da\"},{\"id\":\"2e320d6c-c9ff-4bb3-a84b-45bb4a5ea647\"},{\"id\":\"037e2362-32e7-44cb-8b69-19f3354a5c50\"},{\"id\":\"a9fb1532-92da-4bdc-876d-cf307b03a2e2\"},{\"id\":\"7f296a3c-167c-403d-aaf4-a9123b484d96\"},{\"id\":\"753c6d74-9c09-40fc-83f6-e0dbb50c1c9e\"},{\"id\":\"011927f9-d0d5-4b0f-b83e-f35cf857029e\"},{\"id\":\"81089c81-ccc5-4991-8d33-668d9130808e\"},{\"id\":\"82c83976-8a0d-448a-ba1d-fc921d98316c\"},{\"id\":\"91c78ca7-ffce-4556-bb21-9f61a6204d1f\"},{\"id\":\"e282e9df-0153-4eac-b7e2-4ff5765e43ab\"},{\"id\":\"8dd31c69-c67d-4f9e-8e0c-bc980c0daac6\"},{\"id\":\"6e5b6637-edb6-4485-95ef-6ad9c7b708ed\"},{\"id\":\"fc9d082c-91a3-4406-abd8-38b06275bfae\"},{\"id\":\"cf2ac119-5e37-4851-b0db-7ce3bf07ae03\"},{\"id\":\"28b214a2-fef3-4e53-8cf9-068abdc9af5a\"},{\"id\":\"7cbb5e69-5693-4971-b289-28bb79f1505e\"},{\"id\":\"6b64d5b9-d5e2-484c-8dc8-d0e990799430\"},{\"id\":\"14349222-8785-444c-a767-58d4754d4739\"},{\"id\":\"df6fa62e-5253-4bc8-8bea-a0ac19cfea2c\"},{\"id\":\"00900e0a-05e9-41ba-bbac-44a1bf9a7861\"},{\"id\":\"1de9785e-1070-457f-848c-42306f16628e\"},{\"id\":\"d515f9e4-81f3-4dbd-be84-7a40c065687a\"},{\"id\":\"5974880f-00e2-4ea7-918b-452a8ff27788\"},{\"id\":\"75c8baef-6140-4cc4-9c3d-ad0c06b8ac2f\"},{\"id\":\"ef7f388d-b349-4cfe-9a95-d9009c9200fd\"},{\"id\":\"e4a3320d-48b4-4587-8ae6-d84792edd8dc\"},{\"id\":\"cb107e2b-db35-4ea2-a538-68eb2c4324e1\"},{\"id\":\"73d98beb-e60e-40b7-b6aa-289affd12d78\"},{\"id\":\"8b584910-e1a1-4189-98d6-705ca45118c5\"},{\"id\":\"26da961b-fd7f-41e6-8e85-9c84496c68e9\"},{\"id\":\"63208101-6681-4b9c-aefd-e594771596fb\"},{\"id\":\"88609878-e84a-4b7b-8bd0-33259e4ff744\"},{\"id\":\"50ebe3cd-8c81-4f8f-a0ed-2005dd21e11b\"},{\"id\":\"3954d121-0c87-4237-ba9d-7600f273899e\"},{\"id\":\"64f47fa9-7202-47be-8036-d9e929b6f74c\"},{\"id\":\"7fef1008-68e0-460b-8a83-80b03222913f\"},{\"id\":\"74df46ba-2b65-4325-87bc-fae355ae8415\"},{\"id\":\"29d1fd9d-0778-46d9-ba3a-42b3baa0a3d6\"},{\"id\":\"312aed54-6718-497e-8172-6ab4b28f01c6\"},{\"id\":\"4938701c-e341-49a4-8e5f-ed608b913499\"},{\"id\":\"1aa4909f-1fbc-46e2-89d8-d4baebde95da\"},{\"id\":\"01701487-0670-4802-9d1a-de2c0925e663\"},{\"id\":\"86bc3b17-6937-44d2-9ad6-367e9f7b1f7b\"},{\"id\":\"9897b5a2-468c-45cf-bf70-e8d21e7d96e2\"},{\"id\":\"1b8e2fb9-e815-4396-a667-20da03f8e645\"}],\"cells\":{\"c1738485-35d4-4860-ba12-f516b2bf0c42:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Meal\"},\"c1738485-35d4-4860-ba12-f516b2bf0c42:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Ingredient\"},\"c1738485-35d4-4860-ba12-f516b2bf0c42:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":\"Amount (g)\"},\"c1738485-35d4-4860-ba12-f516b2bf0c42:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":\"Calories\"},\"c1738485-35d4-4860-ba12-f516b2bf0c42:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Notes\"},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Blueberry breakfast\"},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Rolled oats\"},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":60},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":225},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Photo: breakfast-demo.png\"},\"170cffe1-974d-477c-9f2d-112fdb101a6e:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Blueberry breakfast\"},\"170cffe1-974d-477c-9f2d-112fdb101a6e:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Greek yogurt\"},\"170cffe1-974d-477c-9f2d-112fdb101a6e:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":170},\"170cffe1-974d-477c-9f2d-112fdb101a6e:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":100},\"170cffe1-974d-477c-9f2d-112fdb101a6e:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"High-protein breakfast\"},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Blueberry breakfast\"},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Blueberries\"},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":80},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":46},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Fresh fruit\"},\"6c3de42d-ab40-4453-9913-443341e7d5dd:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Lentil bowl\"},\"6c3de42d-ab40-4453-9913-443341e7d5dd:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Red lentils\"},\"6c3de42d-ab40-4453-9913-443341e7d5dd:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":180},\"6c3de42d-ab40-4453-9913-443341e7d5dd:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":209},\"6c3de42d-ab40-4453-9913-443341e7d5dd:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Batch cooked\"},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Lentil bowl\"},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Baby spinach\"},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":30},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":7},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Add after cooking\"},\"b975da70-df79-4997-9f30-e745932521f9:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Salmon rice bowl\"},\"b975da70-df79-4997-9f30-e745932521f9:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Salmon\"},\"b975da70-df79-4997-9f30-e745932521f9:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":150},\"b975da70-df79-4997-9f30-e745932521f9:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":312},\"b975da70-df79-4997-9f30-e745932521f9:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"28cd1693-9497-4d38-bb49-a7fb49a7bb6c\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"8a3d4870-142f-47b6-abc8-976e1e6366b1\",\"label\":\"A\",\"width\":145},{\"id\":\"b1f5530e-19e1-405f-87b5-fa41e313b2f8\",\"label\":\"B\",\"width\":145},{\"id\":\"da32b481-b665-4f44-9c2e-2348fbb5baab\",\"label\":\"C\",\"width\":145},{\"id\":\"01c76aed-e49e-40c2-8e07-273ce9041b2d\",\"label\":\"D\",\"width\":145},{\"id\":\"7165d5f0-ad53-4f92-b537-fb31a1b81407\",\"label\":\"E\",\"width\":145},{\"id\":\"e631e1dc-7a03-4960-b15b-2ab00a399a8c\",\"label\":\"F\",\"width\":145},{\"id\":\"734526c2-f368-4045-b4b4-6e0e24d936fa\",\"label\":\"G\",\"width\":145},{\"id\":\"f7f11d02-da39-4880-9a62-a978f543fdbd\",\"label\":\"H\",\"width\":145},{\"id\":\"469e9c13-fdcd-42d1-aae5-25ca8c61ffab\",\"label\":\"I\",\"width\":145},{\"id\":\"8f03b875-7314-44ec-81c0-c1648fcf2f22\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6\"},{\"id\":\"f947ca25-6593-4454-82d2-2750109ecf70\"},{\"id\":\"b0d22ded-f308-49a8-a84d-e9c4f9107985\"},{\"id\":\"06ae9da3-8721-4a22-82d4-00f703ab9a92\"},{\"id\":\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4\"},{\"id\":\"769a9d68-268a-4c22-bf6d-fed27d176ce0\"},{\"id\":\"8d7a0b18-facd-4954-b596-5f38457dd6b9\"},{\"id\":\"f1256161-a043-49ad-9e78-8c1048beace8\"},{\"id\":\"096fa924-0c2a-4321-bd42-e304928379bf\"},{\"id\":\"3af2dc14-2df6-44e6-96c5-0e364102ccdb\"},{\"id\":\"7a897cee-6aa9-4205-a032-c541c8e05700\"},{\"id\":\"f5e2693a-405f-4fa8-9713-9c3e07a946b0\"},{\"id\":\"8dc399af-878c-49f6-a41d-feeb5f51b7ae\"},{\"id\":\"a6eda513-ccc5-4da4-b845-046539c7ed7e\"},{\"id\":\"2c1dd3db-3a89-427f-add4-9e855cff91a1\"},{\"id\":\"25e4378d-16f5-4747-a0ba-c66480e27902\"},{\"id\":\"ca9d5a52-9451-4d65-b70b-d3cd82c80ea7\"},{\"id\":\"c89c5cec-e2a0-4443-9cd9-b9f285fc05da\"},{\"id\":\"66892565-53d2-47de-a656-c15c984d8de5\"},{\"id\":\"13c6f064-169a-477b-9903-b4957a242bfb\"},{\"id\":\"5ebc0f2b-5a8d-4157-be16-71fc0dd402ab\"},{\"id\":\"869f9ab9-bec0-42ae-bf69-6e67b147f0dc\"},{\"id\":\"b5463b35-3c27-4711-bf32-aadb2ceccbef\"},{\"id\":\"4b9c5166-b13a-4d5b-ab20-6452da1225b2\"},{\"id\":\"d2ffe5e3-68a3-495f-ad24-18603cdd77b6\"},{\"id\":\"6fff2368-4ce1-42cf-9089-4cda89259f5b\"},{\"id\":\"5fa47f94-1723-4bac-ab8d-777ff0f91821\"},{\"id\":\"3cee8714-8720-48f2-978b-5d5ddbc68fce\"},{\"id\":\"ad734b29-3363-4001-84f9-9f33e66cfb60\"},{\"id\":\"a1a7aaf2-97c8-4848-9b40-5a26874afc1f\"},{\"id\":\"ec792986-53b9-4342-b234-c022bc256fc8\"},{\"id\":\"60148e60-1f08-4dc6-ab35-b67f125694ee\"},{\"id\":\"da79edab-6bf6-437d-a145-5a327a2919e8\"},{\"id\":\"241ee143-ec3c-4eb9-8489-1823d811aeb2\"},{\"id\":\"7dc4bc4e-953c-4ea8-85b8-61ca8eb22cbd\"},{\"id\":\"78d8ecf2-e5cc-44ca-9b32-721601f6a0b1\"},{\"id\":\"9e16e737-ead0-45f9-8ef8-dbacc055c660\"},{\"id\":\"918c4681-acf5-4160-b284-6c79cf573e5a\"},{\"id\":\"f8566efe-7d56-4d9a-b17a-48f08e8df167\"},{\"id\":\"c05adab2-1e3e-474c-aaad-d6d52fcb274b\"},{\"id\":\"01ecd7b0-26e0-410b-90f0-73ca73a267fc\"},{\"id\":\"ff7a3910-2c28-466f-994e-e39e46d2e2b2\"},{\"id\":\"ad4c38ab-f782-430b-8a3e-650f2494d2e0\"},{\"id\":\"cf8fbbbe-144b-4f8b-ab66-509423bb35d3\"},{\"id\":\"ccd8bc53-d4a7-4534-b351-6352403cbaff\"},{\"id\":\"a9e494f8-4f77-4bab-8c3a-b545398e2526\"},{\"id\":\"b7342222-58ec-47d2-a7d0-fdaf7fc03da4\"},{\"id\":\"8ef877a7-ce4f-461e-a2de-820a32e8568a\"},{\"id\":\"0f38f3fe-fcbc-4fb9-9d2b-ab53e489a8fe\"},{\"id\":\"b5e7cf04-53c8-4485-9f2e-ae4d36c6ce5b\"},{\"id\":\"8e317d53-8b84-405f-9052-46aa89d855ab\"},{\"id\":\"08d0050b-eab8-408c-935c-e255f9208764\"},{\"id\":\"9b33b2dd-2467-416f-b4be-8a67e3b24c88\"},{\"id\":\"7deffa03-3055-4095-9096-0b6b5b19846e\"},{\"id\":\"1ff6a027-168b-4ec9-afde-8d8998d37a23\"},{\"id\":\"bb12966a-788f-4bea-bfe6-8f51a173efdf\"},{\"id\":\"c4b9b269-0391-4333-ad81-24b761cf6fab\"},{\"id\":\"80c0a41e-8bed-4004-a164-baac71c8c89a\"},{\"id\":\"26b4f41c-4516-4868-861b-88c2127d2234\"},{\"id\":\"d2a8cad1-ad4e-4d02-9471-405a67daeb8d\"},{\"id\":\"a07dd40c-a9ed-4be8-a71f-86a4d5f4ea96\"},{\"id\":\"36190726-b689-4133-8f37-8d128f2a31bb\"},{\"id\":\"3679a432-98fb-4642-8658-956bd195999c\"},{\"id\":\"692b8654-4dfe-42ea-b17d-79a502e0095e\"},{\"id\":\"a281053d-c81f-49d9-8421-c5a0395b25e9\"},{\"id\":\"a6a8c2d9-53af-457a-b644-aca04ff542fe\"},{\"id\":\"0b48aa64-903d-43b7-b040-b13f39e60771\"},{\"id\":\"94b17a24-127b-4035-a11c-ba4aa1ec3516\"},{\"id\":\"95d2ddd8-09ca-4f5d-8d71-31d5a22b0bca\"},{\"id\":\"bcebeb5b-f704-4924-ad53-1495b8115a46\"},{\"id\":\"a48ecf9b-4f6a-48bf-9b95-30fc60d1db03\"},{\"id\":\"89a143b3-289a-42f7-acbd-1ac151ffbdfa\"},{\"id\":\"3ee0ecbf-4220-4cf8-b8e4-d154065bbdae\"},{\"id\":\"639d3179-7609-483e-af9a-8e2d6b297442\"},{\"id\":\"4100f038-b096-44a7-a1a2-b12a217f3624\"},{\"id\":\"17c9e46e-fcc7-4cf5-9b8a-199a184e2f00\"},{\"id\":\"c4bb5915-2ec2-4814-935e-e6d766731571\"},{\"id\":\"b9f443c8-8512-4c26-9827-e87bfd5608fb\"},{\"id\":\"f65b7286-1f83-4282-9081-1628e26a41a8\"},{\"id\":\"488f95fa-7894-4b7b-b5be-06aec75f3aa7\"}],\"cells\":{\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"Date\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Food\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":\"Amount (g)\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":\"Calories\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":\"Protein (g)\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Notes\"},\"f947ca25-6593-4454-82d2-2750109ecf70:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"2026-11-28\"},\"f947ca25-6593-4454-82d2-2750109ecf70:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Blueberry breakfast\"},\"f947ca25-6593-4454-82d2-2750109ecf70:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":310},\"f947ca25-6593-4454-82d2-2750109ecf70:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":371},\"f947ca25-6593-4454-82d2-2750109ecf70:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":23},\"f947ca25-6593-4454-82d2-2750109ecf70:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Breakfast\"},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"2026-11-28\"},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Lentil bowl\"},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":210},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":216},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":17},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Lunch\"},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"2026-11-27\"},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Salmon rice bowl\"},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":350},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":558},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":35},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Dinner\"},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"2026-11-27\"},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Greek yogurt\"},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":170},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":100},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":17},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"8aa287d7-8bdd-4830-a663-405003632404\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"fd9d36fc-5528-4da6-843c-aee410efbe3b\",\"label\":\"A\",\"width\":145},{\"id\":\"2fbb376c-ace3-4614-b831-f3ce6774444f\",\"label\":\"B\",\"width\":145},{\"id\":\"9fca2e30-4984-42eb-9a3b-b77c786af740\",\"label\":\"C\",\"width\":145},{\"id\":\"808fd187-bc3d-4241-8df7-16828b1d9af6\",\"label\":\"D\",\"width\":145},{\"id\":\"d170cd5e-ca14-4d31-94b5-592d5af01420\",\"label\":\"E\",\"width\":145},{\"id\":\"72b57c57-1f06-460c-824d-2645838ce1f7\",\"label\":\"F\",\"width\":145},{\"id\":\"b7f3580d-7ec6-41f6-9ae3-275d96a09dc7\",\"label\":\"G\",\"width\":145},{\"id\":\"86d82317-616a-4ee2-a5d6-a9cdc7e453bf\",\"label\":\"H\",\"width\":145},{\"id\":\"e272aa32-0750-456c-8544-c29c50b6bba9\",\"label\":\"I\",\"width\":145},{\"id\":\"db5472f8-0510-4091-9c93-3a0ccbaec7a7\",\"label\":\"J\",\"width\":145},{\"id\":\"e847fd64-9125-4607-85e5-4c5479f38dca\",\"label\":\"K\",\"width\":145},{\"id\":\"6788a576-1b29-421a-a8af-d49cfb6fa047\",\"label\":\"L\",\"width\":145},{\"id\":\"a65f4889-2a90-4a24-839b-f60f61d74c35\",\"label\":\"M\",\"width\":145},{\"id\":\"4f02b266-0afa-460a-b80c-5a9db893a71e\",\"label\":\"N\",\"width\":145},{\"id\":\"6b6e027e-f112-4b2d-aeb2-37638d8c2268\",\"label\":\"O\",\"width\":145},{\"id\":\"44209c0d-9f65-42b5-b908-ca31a4d6ac3a\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"e1c1cee8-e634-4598-87fb-1aa962a10c29\"},{\"id\":\"2fd1ae94-f1d6-41a4-aff0-8e536bbe5a11\"},{\"id\":\"22e69c85-292e-4b82-bf13-ed818333bcda\"},{\"id\":\"145ec4c2-301b-4be8-ae53-edad1fdda5f7\"},{\"id\":\"9e2bb154-703a-4219-aeb1-f3808ba4b936\"},{\"id\":\"cfc6c240-7013-47c5-9b73-93fbf5c78059\"},{\"id\":\"e709142f-7448-4f37-9434-8757a36c395a\"},{\"id\":\"2c60ccf3-2251-4b4f-907d-7ef6e2e8898f\"},{\"id\":\"84d2bb6d-ff62-4908-9314-f86e746d715e\"},{\"id\":\"85bcec78-34fe-4447-a44f-c0f4ff8fcd5f\"},{\"id\":\"6e5788ca-023e-4273-b0df-113da18980c1\"},{\"id\":\"e8e5fba9-d4a5-4203-a072-ae851492218d\"},{\"id\":\"5736cdaf-2b53-40e3-afa6-4b4165ea753b\"},{\"id\":\"f8d32e75-323f-4784-8f4a-94c4c95c6ddc\"},{\"id\":\"a4b01629-b616-4c92-8fbc-9400108ac70f\"},{\"id\":\"52895bde-bfb6-446d-bf01-3b8b2a5116d2\"},{\"id\":\"d9208a21-9c25-4513-82e3-fef5bba26997\"},{\"id\":\"b310035d-c713-40d5-8b6e-901f29a226fd\"},{\"id\":\"f284e8e0-0137-4a2d-b2f0-141413c30506\"},{\"id\":\"780418f3-3867-46b6-85aa-33c2fac9e837\"},{\"id\":\"2962342b-66ce-4cf6-85d5-f0803e7b0142\"},{\"id\":\"e2c8a224-3480-41ee-b4e7-284b0c94ed3a\"},{\"id\":\"00875aa8-ac41-49bc-a3cb-651dbfee6249\"},{\"id\":\"83c32b4f-bff2-45da-8a89-4b77cbcd9247\"},{\"id\":\"7d5ff6b9-e143-49d5-b204-b3b3d47a21db\"},{\"id\":\"7d7544bf-10f2-4997-b389-1abc2933663a\"},{\"id\":\"befc0a04-bf08-45ee-aba7-e65264063331\"},{\"id\":\"aab89bb9-352e-44a7-9df1-3dc965c32267\"},{\"id\":\"384f4d51-5191-4d0c-a7c9-75f61f26d28c\"},{\"id\":\"57f73438-3e6a-41c2-9300-b953c76cca3b\"},{\"id\":\"489e6ccd-0733-4d5a-972d-39e87a30c2bf\"},{\"id\":\"c3c56937-22da-4cd4-8500-c1534cf68cf8\"},{\"id\":\"961490f8-c5bb-4a51-b035-e089167ef976\"},{\"id\":\"f46f4fde-87e6-47ae-863f-d1479be99d17\"},{\"id\":\"ef6d759c-97cf-4879-9ae4-f2ee0d0d13bf\"},{\"id\":\"4f65f263-dfaf-4b9c-a8a9-0754edeec8db\"},{\"id\":\"936d6e55-1af7-4a9e-b056-3d9fdb77a09d\"},{\"id\":\"7c5b406f-8525-4117-862f-903786d3dfc3\"},{\"id\":\"c2a88439-7773-4309-a856-1269a7975cde\"},{\"id\":\"4a26406b-b6fb-4400-9eb2-2f7709731c39\"},{\"id\":\"f7707b2e-d1f2-40d6-baa7-b5e406a97ca7\"},{\"id\":\"79d629d9-e6a7-4d20-8236-014469709caf\"},{\"id\":\"d360e5d6-0cfc-402b-8741-dfb042a4ccbd\"},{\"id\":\"37591dc1-5779-4912-8ac6-976f392bb243\"},{\"id\":\"1f2996e4-4c00-486a-a279-7bfcbda23147\"},{\"id\":\"2e2b7b9b-afb6-448f-b73d-49cb9be74947\"},{\"id\":\"9d7a30df-8a79-44d8-a897-39311de74ee0\"},{\"id\":\"2e587629-29be-4731-bc6d-de1b76b4f8bf\"},{\"id\":\"61a90e95-4d8a-4f05-8680-489d116c05ec\"},{\"id\":\"f2de7e06-5f44-4809-aace-20fef80d71b0\"},{\"id\":\"86eb22f3-1a67-4057-82bc-4fafd294ab34\"},{\"id\":\"1aeed981-9789-4454-a9b1-658e27ee5037\"},{\"id\":\"38254022-d928-4130-8735-4f719005243e\"},{\"id\":\"99cf8f67-116e-48da-902b-5f8c49c7f8ef\"},{\"id\":\"27596e55-0af5-45e3-8833-9325af47cb0a\"},{\"id\":\"f532ec3f-2296-4083-85cb-8af85aa0d075\"},{\"id\":\"f4dcd731-e23a-48eb-af9a-77d4a5bf7d1c\"},{\"id\":\"757f65ea-c8f2-450c-8d2c-0d11643bd71e\"},{\"id\":\"4b634aea-6d8e-41e6-b6fb-775984457086\"},{\"id\":\"af2bd991-65fb-49f5-8ffa-8845c29516e3\"},{\"id\":\"ef22c0c8-a401-4f45-b7ad-1d04d1657ae9\"},{\"id\":\"ff59d142-b049-448b-8bd7-b9f42761cc63\"},{\"id\":\"af663b92-7b30-4d30-9f39-e9a7d5710644\"},{\"id\":\"e7550666-d87b-45e1-8fcc-6a802e95bf54\"},{\"id\":\"7cd2d2e3-e2ca-414b-948a-07d83196303c\"},{\"id\":\"df6c963c-eca1-42d9-aa08-f58518466ab0\"},{\"id\":\"4cc1db5a-7f65-43cd-b292-b62e2cd20b6b\"},{\"id\":\"5be1394c-2e6d-40cb-96fe-2e9364624f71\"},{\"id\":\"b66cc0db-7081-4609-b38b-4892900df19e\"},{\"id\":\"380741e9-f7d9-4c73-af77-3caacbb95123\"},{\"id\":\"5e751623-30d9-451e-8fe3-f94dc279f958\"},{\"id\":\"2b65bbc6-c859-4e56-8bc5-80a4b0153e96\"},{\"id\":\"9cf58d3f-feab-4cc8-b557-3fcc785a3d6f\"},{\"id\":\"a94fb3a0-4bec-4eb0-bf08-ad701bfd1de8\"},{\"id\":\"4a2f176e-f3bf-4fb4-b931-f480e785a99c\"},{\"id\":\"74928ad9-0ca2-41e5-8b21-40b8fddcd895\"},{\"id\":\"b3a59022-faa5-454e-bb6d-66fc49fce11c\"},{\"id\":\"460689a7-4505-450e-93b1-e7b7b82e011b\"},{\"id\":\"1712d0e2-9683-4d49-b1fa-e64a9b2dcc99\"},{\"id\":\"b6e334e2-4edb-472c-b28a-f60798b1beb5\"},{\"id\":\"16307184-6614-4fa6-a6e5-02aecec891ab\"},{\"id\":\"2b3c7a19-e7c1-4fe0-ae8a-c72a95cac541\"},{\"id\":\"dcbfda62-ea76-44d4-9474-5f69fb467b1c\"},{\"id\":\"fea39922-2624-41d2-85ad-a0ac480ced60\"},{\"id\":\"30673133-ecd8-495b-bd33-45a472975b02\"},{\"id\":\"3508a9e8-caec-467e-9f0c-5be2313ad5bc\"},{\"id\":\"7279f0c4-72d8-4725-8da1-61606e4b354e\"},{\"id\":\"7f63aad4-3c45-4a4f-8523-9759d1bca362\"},{\"id\":\"c0dab2e1-a7e7-4ac4-a28b-963120243766\"},{\"id\":\"13e87119-3cfd-43a2-bf1b-5ec16b2e359c\"},{\"id\":\"18807947-d2df-45cd-bd6b-53063f1708c3\"},{\"id\":\"fdf7429e-5467-481d-9af7-dca53ed2ccce\"},{\"id\":\"ac93fdbe-52a4-499f-b635-717ae603f95d\"},{\"id\":\"85514955-321c-4e91-bf9f-5c026ecab210\"},{\"id\":\"a619ea0f-53cb-447e-bc13-2e1f1b53401b\"},{\"id\":\"85c55c44-d6c2-41fd-9ea4-bce982e755bd\"},{\"id\":\"b5211adb-2d9f-41ba-95dd-e6ee3ea6f589\"},{\"id\":\"2af89881-3f1f-4189-a825-c349e5a6d75d\"},{\"id\":\"cfd3fb3a-6d25-4465-a8e4-88f939aa1790\"},{\"id\":\"62ae4ce7-7b01-43ff-af8f-3cbdba2a4050\"}],\"cells\":{\"e1c1cee8-e634-4598-87fb-1aa962a10c29:fd9d36fc-5528-4da6-843c-aee410efbe3b\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"22e69c85-292e-4b82-bf13-ed818333bcda:fd9d36fc-5528-4da6-843c-aee410efbe3b\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"9e2bb154-703a-4219-aeb1-f3808ba4b936:fd9d36fc-5528-4da6-843c-aee410efbe3b\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"3558988a-a6b2-4ffd-a1d9-8c06c8cf3878\",\"columns\":[\"4616f326-8605-49c6-8289-53bcde02933a\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"0ae30585-482b-465a-852c-76f5cadd4624\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"caf6e1ad-553e-4ee2-a823-eeb246e58706\",\"label\":\"A\",\"width\":145},{\"id\":\"8b77149b-7299-446c-b39d-30e7b4750e14\",\"label\":\"B\",\"width\":145},{\"id\":\"a43bc019-a9e6-4d11-98e6-58311bcd6131\",\"label\":\"C\",\"width\":145},{\"id\":\"c3b3696c-29c5-474d-af98-c89fe7fd5b4a\",\"label\":\"D\",\"width\":145},{\"id\":\"0af6997b-8ce0-4310-9af1-47982675537d\",\"label\":\"E\",\"width\":145},{\"id\":\"5f5cd3ad-0470-47c8-bf62-111c1dbddcb6\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"9b98b94d-3110-4b79-8fc3-f7f952655339\"},{\"id\":\"9d9f26cd-632a-48ca-9097-22a724625230\"},{\"id\":\"4c2d6211-568e-48ec-a2bb-daeed6c12858\"},{\"id\":\"dfdaf1e9-9133-4949-8664-9a8610783fae\"},{\"id\":\"e8d002d9-2bc5-4ff3-9c65-99d8d44355af\"},{\"id\":\"9d83fce3-7c3d-42ce-8f05-670de938a5e9\"},{\"id\":\"16fc2f0d-2b3e-4597-a339-29317db46d93\"},{\"id\":\"8645032c-5109-48fa-9f4c-4714bb0dbee9\"},{\"id\":\"db9cb512-8195-45cf-aa95-0d5a161f2488\"},{\"id\":\"1c7a666e-5612-4459-b2c1-a669d208e2eb\"},{\"id\":\"7aa44b8d-f909-475e-97a0-e4a9d397800a\"},{\"id\":\"7da8cf3f-ebd5-4248-94ce-eb17f469b19c\"},{\"id\":\"1385c188-801d-42c3-a8b1-2676fc84e2ab\"},{\"id\":\"f3281fac-6d03-457f-815d-bdd4446be639\"},{\"id\":\"dc7e3e27-f8a6-415c-9b94-2954df95e3a4\"},{\"id\":\"a56a1514-6813-4cff-bd07-e7df8dec7d2b\"},{\"id\":\"d92b5341-668d-407c-ba9e-0e9c51d26677\"},{\"id\":\"8f13dd5b-8538-4562-845d-4155f07e51fc\"},{\"id\":\"39509e98-0ad8-4f65-b3f3-25faacf54a5c\"},{\"id\":\"6d4895d0-8b0c-4522-9eab-897cccb0f9f2\"}],\"cells\":{\"9b98b94d-3110-4b79-8fc3-f7f952655339:caf6e1ad-553e-4ee2-a823-eeb246e58706\":{\"value\":\"Unit\"},\"9b98b94d-3110-4b79-8fc3-f7f952655339:8b77149b-7299-446c-b39d-30e7b4750e14\":{\"value\":\"Grams\"},\"9d9f26cd-632a-48ca-9097-22a724625230:caf6e1ad-553e-4ee2-a823-eeb246e58706\":{\"value\":\"g\"},\"9d9f26cd-632a-48ca-9097-22a724625230:8b77149b-7299-446c-b39d-30e7b4750e14\":{\"value\":1},\"4c2d6211-568e-48ec-a2bb-daeed6c12858:caf6e1ad-553e-4ee2-a823-eeb246e58706\":{\"value\":\"tbsp\"},\"4c2d6211-568e-48ec-a2bb-daeed6c12858:8b77149b-7299-446c-b39d-30e7b4750e14\":{\"value\":14},\"dfdaf1e9-9133-4949-8664-9a8610783fae:caf6e1ad-553e-4ee2-a823-eeb246e58706\":{\"value\":\"cup\"},\"dfdaf1e9-9133-4949-8664-9a8610783fae:8b77149b-7299-446c-b39d-30e7b4750e14\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"ebb0c283-fa4d-4125-a949-8989a2658dc1\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"93566a49-65f5-4669-a7da-37be1bc7e006\",\"label\":\"A\",\"width\":145},{\"id\":\"415a2389-c5d7-46b9-94d1-511f359a995f\",\"label\":\"B\",\"width\":145},{\"id\":\"bd27b021-ffd7-409e-bdea-6d0305bfb2b3\",\"label\":\"C\",\"width\":145},{\"id\":\"8922cd5c-0c74-4fe1-9e7f-e85fa897c554\",\"label\":\"D\",\"width\":145},{\"id\":\"7dd9d597-48b7-4207-a95b-1070b079ddeb\",\"label\":\"E\",\"width\":145},{\"id\":\"1b2b42bf-4465-4854-a1ca-a71a39dbca92\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"6b63c0d2-d666-4cbc-a301-112c5bb435dc\"},{\"id\":\"3dc9a2b5-77b1-4b75-9fa0-e5c290ae27d5\"},{\"id\":\"f06f8d0a-3797-4828-b2b6-13e8080148a5\"},{\"id\":\"706d2d4d-d8ee-46cb-a7e3-90562e66167d\"},{\"id\":\"e718ae53-0c52-40a4-ac3c-ee077048e270\"},{\"id\":\"4b85756c-1db4-4b40-947f-dc10734fc55a\"},{\"id\":\"7fc07f4b-29fa-4f7c-bdda-adbc95a181ef\"},{\"id\":\"6ed11280-afa5-4fef-8b24-8f3bd7fba49c\"},{\"id\":\"bae7654b-a616-4409-a559-a181c3dc22b7\"},{\"id\":\"333e7306-86cd-4ecc-8fe9-6a7937b6bf24\"},{\"id\":\"3e90e024-f1fe-432d-ad97-8495c872c0d7\"},{\"id\":\"d8749af5-3aaf-4357-8fd7-58940a3aa01f\"},{\"id\":\"ac8340d2-d447-40e0-af28-73e130266b3f\"},{\"id\":\"356129c5-a6f8-47f3-ad03-5b7641d49500\"},{\"id\":\"9324e1f0-2a03-4996-b32b-f607f4fb615f\"},{\"id\":\"8c312fde-c789-4de6-aa50-0a4b804b82d7\"},{\"id\":\"41b39a9b-4607-46f6-9900-aa433020d5bf\"},{\"id\":\"ae57a6a1-fc77-42ac-8750-6298b0350110\"},{\"id\":\"e0744197-7040-4406-a76f-0014c472c769\"},{\"id\":\"094d3942-1da1-4400-8b49-3087148baf08\"}],\"cells\":{\"6b63c0d2-d666-4cbc-a301-112c5bb435dc:93566a49-65f5-4669-a7da-37be1bc7e006\":{\"value\":\"Group\"},\"6b63c0d2-d666-4cbc-a301-112c5bb435dc:415a2389-c5d7-46b9-94d1-511f359a995f\":{\"value\":\"Example\"},\"3dc9a2b5-77b1-4b75-9fa0-e5c290ae27d5:93566a49-65f5-4669-a7da-37be1bc7e006\":{\"value\":\"Grains\"},\"3dc9a2b5-77b1-4b75-9fa0-e5c290ae27d5:415a2389-c5d7-46b9-94d1-511f359a995f\":{\"value\":\"Rolled oats\"},\"f06f8d0a-3797-4828-b2b6-13e8080148a5:93566a49-65f5-4669-a7da-37be1bc7e006\":{\"value\":\"Protein\"},\"f06f8d0a-3797-4828-b2b6-13e8080148a5:415a2389-c5d7-46b9-94d1-511f359a995f\":{\"value\":\"Tofu\"},\"706d2d4d-d8ee-46cb-a7e3-90562e66167d:93566a49-65f5-4669-a7da-37be1bc7e006\":{\"value\":\"Vegetables\"},\"706d2d4d-d8ee-46cb-a7e3-90562e66167d:415a2389-c5d7-46b9-94d1-511f359a995f\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"name\":\"Ingredients\",\"sheet\":\"52c2c0b1-f8f3-4746-819a-0acac4db2f3b\",\"header\":\"850d1a94-a0a4-4c19-bb5d-960ff483059e\",\"columns\":[{\"id\":\"92316cb7-7517-4810-a9b8-439252bcf27c\",\"name\":\"Ingredient\",\"column\":\"04d99826-fcc0-4241-bf70-29f79e67d959\"},{\"id\":\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\",\"name\":\"Serving (g)\",\"column\":\"acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\"},{\"id\":\"162e4623-9ada-4534-97ac-b2c884bb6c8c\",\"name\":\"Calories (kcal)\",\"column\":\"7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\"},{\"id\":\"dd4f2a62-508c-4718-acab-078e39ea2c74\",\"name\":\"Protein (g)\",\"column\":\"337032c6-ab7b-47f2-814f-789ce350841e\"},{\"id\":\"cf24db43-223d-4d03-8b74-e9f33e3a258d\",\"name\":\"Conversion Unit\",\"column\":\"16a1a68c-0c67-4573-9040-d062fc009b4b\"},{\"id\":\"5751a6fb-94cf-43af-8b00-3babcaa548b1\",\"name\":\"Calories per g\",\"column\":\"83827a0d-a076-4026-940b-3d9903034f2f\"}],\"rows\":[\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1\",\"3e7cbd07-2332-4340-b49e-16ef51e53a16\",\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92\",\"80d1d3b6-cd82-4294-9db5-a215bafd0993\",\"fb1d4dfc-6577-481a-9936-a738dfa75b12\",\"0108ce13-04e8-4cd6-8706-1c31f621eda0\",\"5796589b-c2dd-4a49-b130-be70eb616743\",\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27\",\"9ae5472c-073c-4869-bf12-176a7d17cd0c\",\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96\",\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c\",\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e\"]},{\"id\":\"2978a5c0-9ff6-43b2-9679-5f7561faf383\",\"name\":\"Meals\",\"sheet\":\"35f5b082-6b1d-4070-bb6e-2077ba277ce5\",\"header\":\"c1738485-35d4-4860-ba12-f516b2bf0c42\",\"columns\":[{\"id\":\"c908b51c-10b2-4a52-9c9d-7c3838341479\",\"name\":\"Meal\",\"column\":\"eecd735a-5b37-4cbe-ade6-7947b02f966e\"},{\"id\":\"e44c314a-0ed4-4b23-b039-db2341e7276b\",\"name\":\"Ingredient\",\"column\":\"6f9f831a-fcd9-4954-974c-d00865289dda\"},{\"id\":\"7d213008-5ffd-4814-bc4d-eefe04f59059\",\"name\":\"Amount (g)\",\"column\":\"3b675172-ec21-4cba-8668-7ae170621830\"},{\"id\":\"fab2085e-e324-45df-93ac-cd92c25389df\",\"name\":\"Calories\",\"column\":\"25745482-d0ec-41b4-a66d-ac3dfae96af3\"},{\"id\":\"fa4ec2e9-80dd-4afa-a241-8a844f5fe507\",\"name\":\"Notes\",\"column\":\"138626b2-40e1-4f98-b0c5-7d28c3846769\"}],\"rows\":[\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358\",\"170cffe1-974d-477c-9f2d-112fdb101a6e\",\"32e195f2-fdde-4e54-82d3-54ccf5b084ef\",\"6c3de42d-ab40-4453-9913-443341e7d5dd\",\"670dd781-cfe8-4a66-8fc6-9c317ac305b8\",\"b975da70-df79-4997-9f30-e745932521f9\"]},{\"id\":\"12dc470c-3d5a-4842-930c-cafecf28092d\",\"name\":\"Master\",\"sheet\":\"28cd1693-9497-4d38-bb49-a7fb49a7bb6c\",\"header\":\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6\",\"columns\":[{\"id\":\"b9b1cb4b-6184-4545-8d46-5a1145371c20\",\"name\":\"Date\",\"column\":\"8a3d4870-142f-47b6-abc8-976e1e6366b1\"},{\"id\":\"b0909d54-7c96-4d3b-96a2-7b85808d702e\",\"name\":\"Food\",\"column\":\"b1f5530e-19e1-405f-87b5-fa41e313b2f8\"},{\"id\":\"864aa3d6-cf85-4f46-8128-38197ccf8fe9\",\"name\":\"Amount (g)\",\"column\":\"da32b481-b665-4f44-9c2e-2348fbb5baab\"},{\"id\":\"24886d66-f537-4423-9537-12d412e5dc77\",\"name\":\"Calories\",\"column\":\"01c76aed-e49e-40c2-8e07-273ce9041b2d\"},{\"id\":\"c7b1af46-4f2e-454e-99c3-60fdc2d31555\",\"name\":\"Protein (g)\",\"column\":\"7165d5f0-ad53-4f92-b537-fb31a1b81407\"},{\"id\":\"6f0a8c9f-49ca-4743-976a-e764824a2f84\",\"name\":\"Notes\",\"column\":\"e631e1dc-7a03-4960-b15b-2ab00a399a8c\"}],\"rows\":[\"f947ca25-6593-4454-82d2-2750109ecf70\",\"b0d22ded-f308-49a8-a84d-e9c4f9107985\",\"06ae9da3-8721-4a22-82d4-00f703ab9a92\",\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4\"]},{\"id\":\"b433731f-a185-4f4c-af48-1c357b253a7c\",\"name\":\"Units\",\"sheet\":\"0ae30585-482b-465a-852c-76f5cadd4624\",\"header\":\"9b98b94d-3110-4b79-8fc3-f7f952655339\",\"columns\":[{\"id\":\"cfd1b257-6429-44b7-80dc-7c1bdb113a5f\",\"name\":\"Unit\",\"column\":\"caf6e1ad-553e-4ee2-a823-eeb246e58706\"},{\"id\":\"26b305f7-e4ec-40af-9504-476f07c2a5e1\",\"name\":\"Grams\",\"column\":\"8b77149b-7299-446c-b39d-30e7b4750e14\"}],\"rows\":[\"9d9f26cd-632a-48ca-9097-22a724625230\",\"4c2d6211-568e-48ec-a2bb-daeed6c12858\",\"dfdaf1e9-9133-4949-8664-9a8610783fae\"]},{\"id\":\"2a2108d3-548d-4496-9881-714226c65155\",\"name\":\"FoodGroups\",\"sheet\":\"ebb0c283-fa4d-4125-a949-8989a2658dc1\",\"header\":\"6b63c0d2-d666-4cbc-a301-112c5bb435dc\",\"columns\":[{\"id\":\"a1cdefc9-2927-479a-a814-59d655917d84\",\"name\":\"Group\",\"column\":\"93566a49-65f5-4669-a7da-37be1bc7e006\"},{\"id\":\"9e09cf3a-f296-4268-a689-b4679a8659eb\",\"name\":\"Example\",\"column\":\"415a2389-c5d7-46b9-94d1-511f359a995f\"}],\"rows\":[\"3dc9a2b5-77b1-4b75-9fa0-e5c290ae27d5\",\"f06f8d0a-3797-4828-b2b6-13e8080148a5\",\"706d2d4d-d8ee-46cb-a7e3-90562e66167d\"]}],\"names\":[],\"pickerSources\":{}}"
Received: "{\"schema\":1,\"id\":\"fb76a12b-d9dc-475f-a42b-6709984d67cb\",\"title\":\"Everyday nutrition - synthetic demo\",\"revision\":0,\"sheets\":[{\"id\":\"52c2c0b1-f8f3-4746-819a-0acac4db2f3b\",\"name\":\"Ingredients\",\"color\":\"#307867\",\"columns\":[{\"id\":\"04d99826-fcc0-4241-bf70-29f79e67d959\",\"label\":\"A\",\"width\":145},{\"id\":\"acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\",\"label\":\"B\",\"width\":145},{\"id\":\"7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\",\"label\":\"C\",\"width\":145},{\"id\":\"337032c6-ab7b-47f2-814f-789ce350841e\",\"label\":\"D\",\"width\":145},{\"id\":\"16a1a68c-0c67-4573-9040-d062fc009b4b\",\"label\":\"E\",\"width\":145},{\"id\":\"83827a0d-a076-4026-940b-3d9903034f2f\",\"label\":\"F\",\"width\":145},{\"id\":\"e1eac22e-8214-4ca5-9b2a-5fa4285a4b08\",\"label\":\"G\",\"width\":145},{\"id\":\"1952af43-4dd2-44e3-a189-0b39e5d73b03\",\"label\":\"H\",\"width\":145},{\"id\":\"bb296a4e-7227-4c90-be3a-f13c5179c66b\",\"label\":\"I\",\"width\":145},{\"id\":\"225761e2-15f6-4379-b90f-daaaea81d176\",\"label\":\"J\",\"width\":145},{\"id\":\"ef2634ce-3811-4362-a9b9-48485f2bb9fb\",\"label\":\"K\",\"width\":145},{\"id\":\"08eba6a0-8651-4886-847e-1ec045c8eef5\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"850d1a94-a0a4-4c19-bb5d-960ff483059e\"},{\"id\":\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1\"},{\"id\":\"3e7cbd07-2332-4340-b49e-16ef51e53a16\"},{\"id\":\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92\"},{\"id\":\"80d1d3b6-cd82-4294-9db5-a215bafd0993\"},{\"id\":\"fb1d4dfc-6577-481a-9936-a738dfa75b12\"},{\"id\":\"0108ce13-04e8-4cd6-8706-1c31f621eda0\"},{\"id\":\"5796589b-c2dd-4a49-b130-be70eb616743\"},{\"id\":\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27\"},{\"id\":\"9ae5472c-073c-4869-bf12-176a7d17cd0c\"},{\"id\":\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96\"},{\"id\":\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c\"},{\"id\":\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e\"},{\"id\":\"55613d43-7b30-48b0-b203-6cf0e72a1b21\"},{\"id\":\"45077d13-cdf5-4692-9748-161de02dad1b\"},{\"id\":\"21adec61-6536-4ef5-94fd-1ceebbc5cda9\"},{\"id\":\"7058e134-ee1e-4bfd-a9ef-82c137a24063\"},{\"id\":\"98a39fed-ded9-4929-afe2-44995409e442\"},{\"id\":\"c8bc0902-817f-4c99-98c6-03e8f773569a\"},{\"id\":\"8f2aec23-e3f4-46dd-ba5e-229356266ff8\"},{\"id\":\"22ee9b45-4a85-40a3-a607-95cc4104ee5d\"},{\"id\":\"c72e4525-d18d-419b-83c3-2716802798c8\"},{\"id\":\"fadf691f-1086-4828-9327-4c52b6b04f0a\"},{\"id\":\"37bdb7b4-5120-4022-b13e-dd9e2eb3c678\"},{\"id\":\"e834622b-15e6-40c6-b691-6f3eab3ec4ce\"},{\"id\":\"aa3c40f1-dfb6-428d-857f-32da74bb0eef\"},{\"id\":\"f29d3ff0-0619-4c63-88a5-28f21933d7a0\"},{\"id\":\"0c5f6c90-ab83-4b43-9172-6508c795b827\"},{\"id\":\"28588151-82bb-4589-8d6f-821a4f9c7329\"},{\"id\":\"16f4a4de-e1b1-4077-9f1e-ff223732188a\"},{\"id\":\"e8fa343a-7642-4e48-bafd-9de0282e2b6b\"},{\"id\":\"11a3039f-6965-4012-8e0d-745d9f5bb7cb\"},{\"id\":\"f5e0a8b3-edc1-4f3a-a930-aeea55f6fc73\"},{\"id\":\"7d5b10b8-5c4d-4105-af6e-1a852b60aa9a\"},{\"id\":\"a474b67b-fd52-4bbf-9be5-de4d6d856063\"},{\"id\":\"d1614792-58df-4f19-b6fc-04e7c8bed270\"},{\"id\":\"0042538e-3724-4ac1-b44c-cea029c9f717\"},{\"id\":\"897f66ce-2357-436a-b3fa-78bffaf1f2b9\"},{\"id\":\"e78b5fc3-453d-43e3-8f5c-099a9ad23c75\"},{\"id\":\"fabcce25-64b7-43ac-8dcc-ac30568450a2\"},{\"id\":\"4c43211a-d840-42cf-a45f-e3b28be7dafc\"},{\"id\":\"080fee43-eaf6-47c8-bec2-6ba2156ac2c8\"},{\"id\":\"ca8c9f95-4869-4cd2-b7ae-804809322571\"},{\"id\":\"d40c1ccb-25b6-40d6-86c6-67a5431e3019\"},{\"id\":\"10c5a4a9-70a0-4d1f-b654-9c5730d0d562\"},{\"id\":\"6131866b-50f8-412d-a61a-2f9665b32cf1\"},{\"id\":\"ef31bd5f-add2-4901-b87e-27b0cea3b5fe\"},{\"id\":\"e2c89c0a-b052-4b16-93a3-a28765f7d439\"},{\"id\":\"06f66665-de34-4f33-92a4-f5bf66fb0fda\"},{\"id\":\"760c2651-9aa9-439c-b30d-1d1dd276c002\"},{\"id\":\"8126e258-710a-471c-b4ce-4bdfac915705\"},{\"id\":\"a60718cd-1931-428a-9fb9-10d29ea1ac75\"},{\"id\":\"a4f9897c-6ea7-4c53-9c5e-c744d09ca97f\"},{\"id\":\"3c8f50c3-8627-400f-9383-4f77439b1a58\"},{\"id\":\"55c33706-bbf4-4ba7-8409-6afe5b53fdc3\"},{\"id\":\"644a27c9-00ac-4be4-8cc7-4392f550ab16\"},{\"id\":\"51f261d3-3b6d-4ddb-af3f-033bb4431bd8\"},{\"id\":\"2e886f1f-f3b7-4942-8a34-5ad41dfbf35a\"},{\"id\":\"78029ec8-284c-45cd-bebc-d2b9b4c9a2e2\"},{\"id\":\"95d33cc2-d116-4561-80d1-0510b541538f\"},{\"id\":\"d00f80ff-da09-4c77-925a-c9ee266dd443\"},{\"id\":\"6c90f142-297e-40e1-ba9a-5cc469ed906b\"},{\"id\":\"8346ac49-f0da-4629-a53d-acf275a107f9\"},{\"id\":\"b14372c7-b453-4827-bc0e-4b1b96257ae0\"},{\"id\":\"40c17a21-f8e4-4a4c-9fcc-3336ac6e0b85\"},{\"id\":\"ee94c847-11a8-4c40-88bf-f5f3ad76e627\"},{\"id\":\"558c634b-3fa8-401a-b320-ca012056e951\"},{\"id\":\"5e160aca-7dc2-4c4a-9add-371f79fc00f2\"},{\"id\":\"54a4319c-b951-4bde-918c-1d1a491f0469\"},{\"id\":\"9718b63f-4dd8-43a2-a52a-de067e7c4742\"},{\"id\":\"c029d148-8f6f-42cb-a2ec-a230e36bbce6\"},{\"id\":\"22f98153-0bad-452b-9f90-bda6f9830af3\"},{\"id\":\"fa727ca3-9d02-4cc8-b6af-359298b770ad\"},{\"id\":\"d6002e9d-c493-42f1-93ab-466453659bb6\"},{\"id\":\"bc1de187-769b-4e02-badc-83b08dafd19a\"},{\"id\":\"d12cb36b-5ffb-4171-a819-49d722dfcb3e\"},{\"id\":\"de3f57d0-3fbb-4de1-825f-b5adc5e63529\"},{\"id\":\"13ed6f08-73cc-4fcb-9e9c-e1b7e8f2c4fa\"},{\"id\":\"f6763f4d-0da7-4076-a62c-03d304bdff25\"},{\"id\":\"bc0c9039-0e5f-45f4-b899-398d320896e8\"}],\"cells\":{\"850d1a94-a0a4-4c19-bb5d-960ff483059e:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Ingredient\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":\"Serving (g)\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":\"Calories (kcal)\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":\"Protein (g)\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"Conversion Unit\"},\"850d1a94-a0a4-4c19-bb5d-960ff483059e:83827a0d-a076-4026-940b-3d9903034f2f\":{\"value\":\"Calories per g\"},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Rolled oats\"},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":40},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":150},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":5},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"cup\"},\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Greek yogurt\"},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":170},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":100},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":17},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"tub\"},\"3e7cbd07-2332-4340-b49e-16ef51e53a16:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Blueberries\"},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":57},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":0.7},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Red lentils\"},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":116},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":9},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"80d1d3b6-cd82-4294-9db5-a215bafd0993:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Brown rice\"},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":123},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":2.7},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"fb1d4dfc-6577-481a-9936-a738dfa75b12:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Chickpeas\"},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":164},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":8.9},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"0108ce13-04e8-4cd6-8706-1c31f621eda0:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"5796589b-c2dd-4a49-b130-be70eb616743:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Baby spinach\"},\"5796589b-c2dd-4a49-b130-be70eb616743:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":30},\"5796589b-c2dd-4a49-b130-be70eb616743:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":7},\"5796589b-c2dd-4a49-b130-be70eb616743:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":0.9},\"5796589b-c2dd-4a49-b130-be70eb616743:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"cup\"},\"5796589b-c2dd-4a49-b130-be70eb616743:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Salmon\"},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":208},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":20},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Avocado\"},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":160},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":2},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"9ae5472c-073c-4869-bf12-176a7d17cd0c:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Olive oil\"},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":14},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":119},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":0},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"tbsp\"},\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Egg\"},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":50},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":72},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":6.3},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"each\"},\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Tofu\"},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\":{\"value\":100},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\":{\"value\":144},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:337032c6-ab7b-47f2-814f-789ce350841e\":{\"value\":17},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:16a1a68c-0c67-4573-9040-d062fc009b4b\":{\"value\":\"g\"},\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e:83827a0d-a076-4026-940b-3d9903034f2f\":{\"original\":\"=[@[Calories (kcal)]]/[@[Serving (g)]]\",\"formula\":{\"kind\":\"binary\",\"op\":\"/\",\"left\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"162e4623-9ada-4534-97ac-b2c884bb6c8c\"],\"mode\":\"row\",\"implicit\":true},\"right\":{\"kind\":\"structured\",\"table\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"columns\":[\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\"],\"mode\":\"row\",\"implicit\":true}},\"spillHint\":false},\"55613d43-7b30-48b0-b203-6cf0e72a1b21:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Demo imported ingredients 1\"},\"45077d13-cdf5-4692-9748-161de02dad1b:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Demo imported ingredients 2\"},\"21adec61-6536-4ef5-94fd-1ceebbc5cda9:04d99826-fcc0-4241-bf70-29f79e67d959\":{\"value\":\"Demo imported ingredients 3\"}},\"groups\":[],\"validations\":[]},{\"id\":\"35f5b082-6b1d-4070-bb6e-2077ba277ce5\",\"name\":\"Meals\",\"color\":\"#307867\",\"columns\":[{\"id\":\"eecd735a-5b37-4cbe-ade6-7947b02f966e\",\"label\":\"A\",\"width\":145},{\"id\":\"6f9f831a-fcd9-4954-974c-d00865289dda\",\"label\":\"B\",\"width\":145},{\"id\":\"3b675172-ec21-4cba-8668-7ae170621830\",\"label\":\"C\",\"width\":145},{\"id\":\"25745482-d0ec-41b4-a66d-ac3dfae96af3\",\"label\":\"D\",\"width\":145},{\"id\":\"138626b2-40e1-4f98-b0c5-7d28c3846769\",\"label\":\"E\",\"width\":145},{\"id\":\"a60a5468-75b6-4595-ba29-cd4256066c78\",\"label\":\"F\",\"width\":145},{\"id\":\"60e58d91-4452-45c4-bf4a-8f22f003cf1c\",\"label\":\"G\",\"width\":145},{\"id\":\"5bf3f095-633d-485f-802b-b248bb933067\",\"label\":\"H\",\"width\":145},{\"id\":\"c443b2b2-a031-4e16-b6eb-1bd3d997d47c\",\"label\":\"I\",\"width\":145},{\"id\":\"a89f0aa3-1742-4299-8750-ae63a80768df\",\"label\":\"J\",\"width\":145},{\"id\":\"c0b391ae-dbeb-4353-8cc3-716959c86635\",\"label\":\"K\",\"width\":145},{\"id\":\"e1ab9e95-f7fb-49cc-ac24-f54107979ad9\",\"label\":\"L\",\"width\":145}],\"rows\":[{\"id\":\"c1738485-35d4-4860-ba12-f516b2bf0c42\"},{\"id\":\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358\"},{\"id\":\"170cffe1-974d-477c-9f2d-112fdb101a6e\"},{\"id\":\"32e195f2-fdde-4e54-82d3-54ccf5b084ef\"},{\"id\":\"6c3de42d-ab40-4453-9913-443341e7d5dd\"},{\"id\":\"670dd781-cfe8-4a66-8fc6-9c317ac305b8\"},{\"id\":\"b975da70-df79-4997-9f30-e745932521f9\"},{\"id\":\"4e2ea7dd-a5d0-4a6c-b1f8-ab29008f5119\"},{\"id\":\"3e5c2435-e464-4fad-b57d-51056608c359\"},{\"id\":\"f3cae9e5-5df9-489a-a11c-05e79091eb21\"},{\"id\":\"3df0c8ad-86b9-4a69-8b55-14a5db9c8fbe\"},{\"id\":\"3ad95178-1cba-4c2e-adfb-03f06bc6f15a\"},{\"id\":\"67ba8148-d349-4fb0-9d41-0e43ca848525\"},{\"id\":\"7a04a282-75f6-47d6-869b-5f1fcb0137a6\"},{\"id\":\"d838945e-a3df-47bd-b725-f2d493df44ed\"},{\"id\":\"c53ef7d2-6e10-4832-8c86-e0c51c717371\"},{\"id\":\"50f8f45c-b103-47a2-b6d5-f7fff321ad20\"},{\"id\":\"22139fd8-54dc-4bca-9a8c-608ddce8da1c\"},{\"id\":\"e2864053-ee04-4933-825c-c7813e5cbd38\"},{\"id\":\"4e617436-482e-428c-a04d-b04758bc7d8a\"},{\"id\":\"5bcd7899-f6f9-4238-a555-5496b627cb62\"},{\"id\":\"e7412929-5bae-4ff3-abb3-a856de59a2e0\"},{\"id\":\"d105bb21-21e6-4cae-b5de-a6fc4de6a039\"},{\"id\":\"9dc99b37-4295-40c7-899f-1664e7cfe05e\"},{\"id\":\"6cd973ad-d160-4b72-9248-94112bfcc7fc\"},{\"id\":\"d230b95c-926a-4d47-96ca-4af3425e5eae\"},{\"id\":\"fa81b383-90b0-43b8-beca-36ae0c0a8771\"},{\"id\":\"f5dd2f2c-554a-4b6e-9a32-2dc13af34dfb\"},{\"id\":\"d74b3035-3e7d-4575-9d05-fd579eae8336\"},{\"id\":\"313ad5ff-a5c6-4fdd-b30b-d73c8e8f7e1b\"},{\"id\":\"8310b321-bffe-4240-a21b-c2e644c56537\"},{\"id\":\"a7f12b1f-0959-4783-9755-9dc792763177\"},{\"id\":\"c27672d7-58c1-4412-8cbf-6a6e38e54f0b\"},{\"id\":\"45e428cd-a7bf-4cd6-98a9-2d26dcf7d41c\"},{\"id\":\"886612ea-8e4b-4f2f-b378-a4a769d7693f\"},{\"id\":\"55a07756-567c-448c-b1a9-5d8457409fa1\"},{\"id\":\"7695c085-c7ce-4995-bc69-807648ffb7ba\"},{\"id\":\"d5232d7a-0fa4-421d-aa6a-82879ebb42b3\"},{\"id\":\"517dba79-1fcd-4dd2-88bf-4578a8188f81\"},{\"id\":\"34862a8b-75ba-4429-933a-31f94b071aa6\"},{\"id\":\"160fe85a-a3b0-4f12-bc5d-9ac340fd5861\"},{\"id\":\"f13a2351-8461-43fc-9c53-35bf1c83ec91\"},{\"id\":\"d356133a-b7cd-43ed-bd86-cffa4d2ff13f\"},{\"id\":\"4ac0bd57-4761-409f-b19a-791e281caece\"},{\"id\":\"a1561147-93a5-4579-b769-1a2911d0087d\"},{\"id\":\"161f9f1e-a0bf-4bfc-8eb8-388fe6898a2c\"},{\"id\":\"a65b552e-8060-4516-901d-b0de95779569\"},{\"id\":\"7c6c7dc9-8abc-49db-9809-c9d8ea74badf\"},{\"id\":\"7582dfe2-f5c9-4a75-a936-d29516ab6939\"},{\"id\":\"9a80ac53-67c0-4dea-89b3-1f1e5760b4ab\"},{\"id\":\"bd9cdbe5-25db-4613-b94e-4c82cf5e3a4d\"},{\"id\":\"cb295c80-1cf2-49ec-ac6b-9e96237d6d58\"},{\"id\":\"e7f25481-0bb9-4964-bb89-5971beb9a9bc\"},{\"id\":\"537e3561-56fe-4c37-8896-0f103d19d167\"},{\"id\":\"84e5718c-539e-4656-9c90-e875b9fbf4da\"},{\"id\":\"2e320d6c-c9ff-4bb3-a84b-45bb4a5ea647\"},{\"id\":\"037e2362-32e7-44cb-8b69-19f3354a5c50\"},{\"id\":\"a9fb1532-92da-4bdc-876d-cf307b03a2e2\"},{\"id\":\"7f296a3c-167c-403d-aaf4-a9123b484d96\"},{\"id\":\"753c6d74-9c09-40fc-83f6-e0dbb50c1c9e\"},{\"id\":\"011927f9-d0d5-4b0f-b83e-f35cf857029e\"},{\"id\":\"81089c81-ccc5-4991-8d33-668d9130808e\"},{\"id\":\"82c83976-8a0d-448a-ba1d-fc921d98316c\"},{\"id\":\"91c78ca7-ffce-4556-bb21-9f61a6204d1f\"},{\"id\":\"e282e9df-0153-4eac-b7e2-4ff5765e43ab\"},{\"id\":\"8dd31c69-c67d-4f9e-8e0c-bc980c0daac6\"},{\"id\":\"6e5b6637-edb6-4485-95ef-6ad9c7b708ed\"},{\"id\":\"fc9d082c-91a3-4406-abd8-38b06275bfae\"},{\"id\":\"cf2ac119-5e37-4851-b0db-7ce3bf07ae03\"},{\"id\":\"28b214a2-fef3-4e53-8cf9-068abdc9af5a\"},{\"id\":\"7cbb5e69-5693-4971-b289-28bb79f1505e\"},{\"id\":\"6b64d5b9-d5e2-484c-8dc8-d0e990799430\"},{\"id\":\"14349222-8785-444c-a767-58d4754d4739\"},{\"id\":\"df6fa62e-5253-4bc8-8bea-a0ac19cfea2c\"},{\"id\":\"00900e0a-05e9-41ba-bbac-44a1bf9a7861\"},{\"id\":\"1de9785e-1070-457f-848c-42306f16628e\"},{\"id\":\"d515f9e4-81f3-4dbd-be84-7a40c065687a\"},{\"id\":\"5974880f-00e2-4ea7-918b-452a8ff27788\"},{\"id\":\"75c8baef-6140-4cc4-9c3d-ad0c06b8ac2f\"},{\"id\":\"ef7f388d-b349-4cfe-9a95-d9009c9200fd\"},{\"id\":\"e4a3320d-48b4-4587-8ae6-d84792edd8dc\"},{\"id\":\"cb107e2b-db35-4ea2-a538-68eb2c4324e1\"},{\"id\":\"73d98beb-e60e-40b7-b6aa-289affd12d78\"},{\"id\":\"8b584910-e1a1-4189-98d6-705ca45118c5\"},{\"id\":\"26da961b-fd7f-41e6-8e85-9c84496c68e9\"},{\"id\":\"63208101-6681-4b9c-aefd-e594771596fb\"},{\"id\":\"88609878-e84a-4b7b-8bd0-33259e4ff744\"},{\"id\":\"50ebe3cd-8c81-4f8f-a0ed-2005dd21e11b\"},{\"id\":\"3954d121-0c87-4237-ba9d-7600f273899e\"},{\"id\":\"64f47fa9-7202-47be-8036-d9e929b6f74c\"},{\"id\":\"7fef1008-68e0-460b-8a83-80b03222913f\"},{\"id\":\"74df46ba-2b65-4325-87bc-fae355ae8415\"},{\"id\":\"29d1fd9d-0778-46d9-ba3a-42b3baa0a3d6\"},{\"id\":\"312aed54-6718-497e-8172-6ab4b28f01c6\"},{\"id\":\"4938701c-e341-49a4-8e5f-ed608b913499\"},{\"id\":\"1aa4909f-1fbc-46e2-89d8-d4baebde95da\"},{\"id\":\"01701487-0670-4802-9d1a-de2c0925e663\"},{\"id\":\"86bc3b17-6937-44d2-9ad6-367e9f7b1f7b\"},{\"id\":\"9897b5a2-468c-45cf-bf70-e8d21e7d96e2\"},{\"id\":\"1b8e2fb9-e815-4396-a667-20da03f8e645\"}],\"cells\":{\"c1738485-35d4-4860-ba12-f516b2bf0c42:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Meal\"},\"c1738485-35d4-4860-ba12-f516b2bf0c42:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Ingredient\"},\"c1738485-35d4-4860-ba12-f516b2bf0c42:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":\"Amount (g)\"},\"c1738485-35d4-4860-ba12-f516b2bf0c42:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":\"Calories\"},\"c1738485-35d4-4860-ba12-f516b2bf0c42:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Notes\"},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Blueberry breakfast\"},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Rolled oats\"},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":60},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":225},\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Photo: breakfast-demo.png\"},\"170cffe1-974d-477c-9f2d-112fdb101a6e:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Blueberry breakfast\"},\"170cffe1-974d-477c-9f2d-112fdb101a6e:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Greek yogurt\"},\"170cffe1-974d-477c-9f2d-112fdb101a6e:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":170},\"170cffe1-974d-477c-9f2d-112fdb101a6e:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":100},\"170cffe1-974d-477c-9f2d-112fdb101a6e:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"High-protein breakfast\"},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Blueberry breakfast\"},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Blueberries\"},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":80},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":46},\"32e195f2-fdde-4e54-82d3-54ccf5b084ef:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Fresh fruit\"},\"6c3de42d-ab40-4453-9913-443341e7d5dd:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Lentil bowl\"},\"6c3de42d-ab40-4453-9913-443341e7d5dd:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Red lentils\"},\"6c3de42d-ab40-4453-9913-443341e7d5dd:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":180},\"6c3de42d-ab40-4453-9913-443341e7d5dd:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":209},\"6c3de42d-ab40-4453-9913-443341e7d5dd:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Batch cooked\"},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Lentil bowl\"},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Baby spinach\"},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":30},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":7},\"670dd781-cfe8-4a66-8fc6-9c317ac305b8:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Add after cooking\"},\"b975da70-df79-4997-9f30-e745932521f9:eecd735a-5b37-4cbe-ade6-7947b02f966e\":{\"value\":\"Salmon rice bowl\"},\"b975da70-df79-4997-9f30-e745932521f9:6f9f831a-fcd9-4954-974c-d00865289dda\":{\"value\":\"Salmon\"},\"b975da70-df79-4997-9f30-e745932521f9:3b675172-ec21-4cba-8668-7ae170621830\":{\"value\":150},\"b975da70-df79-4997-9f30-e745932521f9:25745482-d0ec-41b4-a66d-ac3dfae96af3\":{\"value\":312},\"b975da70-df79-4997-9f30-e745932521f9:138626b2-40e1-4f98-b0c5-7d28c3846769\":{\"value\":\"Photo: dinner-demo.png\"}},\"groups\":[],\"validations\":[]},{\"id\":\"28cd1693-9497-4d38-bb49-a7fb49a7bb6c\",\"name\":\"Master\",\"color\":\"#307867\",\"columns\":[{\"id\":\"8a3d4870-142f-47b6-abc8-976e1e6366b1\",\"label\":\"A\",\"width\":145},{\"id\":\"b1f5530e-19e1-405f-87b5-fa41e313b2f8\",\"label\":\"B\",\"width\":145},{\"id\":\"da32b481-b665-4f44-9c2e-2348fbb5baab\",\"label\":\"C\",\"width\":145},{\"id\":\"01c76aed-e49e-40c2-8e07-273ce9041b2d\",\"label\":\"D\",\"width\":145},{\"id\":\"7165d5f0-ad53-4f92-b537-fb31a1b81407\",\"label\":\"E\",\"width\":145},{\"id\":\"e631e1dc-7a03-4960-b15b-2ab00a399a8c\",\"label\":\"F\",\"width\":145},{\"id\":\"734526c2-f368-4045-b4b4-6e0e24d936fa\",\"label\":\"G\",\"width\":145},{\"id\":\"f7f11d02-da39-4880-9a62-a978f543fdbd\",\"label\":\"H\",\"width\":145},{\"id\":\"469e9c13-fdcd-42d1-aae5-25ca8c61ffab\",\"label\":\"I\",\"width\":145},{\"id\":\"8f03b875-7314-44ec-81c0-c1648fcf2f22\",\"label\":\"J\",\"width\":145}],\"rows\":[{\"id\":\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6\"},{\"id\":\"f947ca25-6593-4454-82d2-2750109ecf70\"},{\"id\":\"b0d22ded-f308-49a8-a84d-e9c4f9107985\"},{\"id\":\"06ae9da3-8721-4a22-82d4-00f703ab9a92\"},{\"id\":\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4\"},{\"id\":\"769a9d68-268a-4c22-bf6d-fed27d176ce0\"},{\"id\":\"8d7a0b18-facd-4954-b596-5f38457dd6b9\"},{\"id\":\"f1256161-a043-49ad-9e78-8c1048beace8\"},{\"id\":\"096fa924-0c2a-4321-bd42-e304928379bf\"},{\"id\":\"3af2dc14-2df6-44e6-96c5-0e364102ccdb\"},{\"id\":\"7a897cee-6aa9-4205-a032-c541c8e05700\"},{\"id\":\"f5e2693a-405f-4fa8-9713-9c3e07a946b0\"},{\"id\":\"8dc399af-878c-49f6-a41d-feeb5f51b7ae\"},{\"id\":\"a6eda513-ccc5-4da4-b845-046539c7ed7e\"},{\"id\":\"2c1dd3db-3a89-427f-add4-9e855cff91a1\"},{\"id\":\"25e4378d-16f5-4747-a0ba-c66480e27902\"},{\"id\":\"ca9d5a52-9451-4d65-b70b-d3cd82c80ea7\"},{\"id\":\"c89c5cec-e2a0-4443-9cd9-b9f285fc05da\"},{\"id\":\"66892565-53d2-47de-a656-c15c984d8de5\"},{\"id\":\"13c6f064-169a-477b-9903-b4957a242bfb\"},{\"id\":\"5ebc0f2b-5a8d-4157-be16-71fc0dd402ab\"},{\"id\":\"869f9ab9-bec0-42ae-bf69-6e67b147f0dc\"},{\"id\":\"b5463b35-3c27-4711-bf32-aadb2ceccbef\"},{\"id\":\"4b9c5166-b13a-4d5b-ab20-6452da1225b2\"},{\"id\":\"d2ffe5e3-68a3-495f-ad24-18603cdd77b6\"},{\"id\":\"6fff2368-4ce1-42cf-9089-4cda89259f5b\"},{\"id\":\"5fa47f94-1723-4bac-ab8d-777ff0f91821\"},{\"id\":\"3cee8714-8720-48f2-978b-5d5ddbc68fce\"},{\"id\":\"ad734b29-3363-4001-84f9-9f33e66cfb60\"},{\"id\":\"a1a7aaf2-97c8-4848-9b40-5a26874afc1f\"},{\"id\":\"ec792986-53b9-4342-b234-c022bc256fc8\"},{\"id\":\"60148e60-1f08-4dc6-ab35-b67f125694ee\"},{\"id\":\"da79edab-6bf6-437d-a145-5a327a2919e8\"},{\"id\":\"241ee143-ec3c-4eb9-8489-1823d811aeb2\"},{\"id\":\"7dc4bc4e-953c-4ea8-85b8-61ca8eb22cbd\"},{\"id\":\"78d8ecf2-e5cc-44ca-9b32-721601f6a0b1\"},{\"id\":\"9e16e737-ead0-45f9-8ef8-dbacc055c660\"},{\"id\":\"918c4681-acf5-4160-b284-6c79cf573e5a\"},{\"id\":\"f8566efe-7d56-4d9a-b17a-48f08e8df167\"},{\"id\":\"c05adab2-1e3e-474c-aaad-d6d52fcb274b\"},{\"id\":\"01ecd7b0-26e0-410b-90f0-73ca73a267fc\"},{\"id\":\"ff7a3910-2c28-466f-994e-e39e46d2e2b2\"},{\"id\":\"ad4c38ab-f782-430b-8a3e-650f2494d2e0\"},{\"id\":\"cf8fbbbe-144b-4f8b-ab66-509423bb35d3\"},{\"id\":\"ccd8bc53-d4a7-4534-b351-6352403cbaff\"},{\"id\":\"a9e494f8-4f77-4bab-8c3a-b545398e2526\"},{\"id\":\"b7342222-58ec-47d2-a7d0-fdaf7fc03da4\"},{\"id\":\"8ef877a7-ce4f-461e-a2de-820a32e8568a\"},{\"id\":\"0f38f3fe-fcbc-4fb9-9d2b-ab53e489a8fe\"},{\"id\":\"b5e7cf04-53c8-4485-9f2e-ae4d36c6ce5b\"},{\"id\":\"8e317d53-8b84-405f-9052-46aa89d855ab\"},{\"id\":\"08d0050b-eab8-408c-935c-e255f9208764\"},{\"id\":\"9b33b2dd-2467-416f-b4be-8a67e3b24c88\"},{\"id\":\"7deffa03-3055-4095-9096-0b6b5b19846e\"},{\"id\":\"1ff6a027-168b-4ec9-afde-8d8998d37a23\"},{\"id\":\"bb12966a-788f-4bea-bfe6-8f51a173efdf\"},{\"id\":\"c4b9b269-0391-4333-ad81-24b761cf6fab\"},{\"id\":\"80c0a41e-8bed-4004-a164-baac71c8c89a\"},{\"id\":\"26b4f41c-4516-4868-861b-88c2127d2234\"},{\"id\":\"d2a8cad1-ad4e-4d02-9471-405a67daeb8d\"},{\"id\":\"a07dd40c-a9ed-4be8-a71f-86a4d5f4ea96\"},{\"id\":\"36190726-b689-4133-8f37-8d128f2a31bb\"},{\"id\":\"3679a432-98fb-4642-8658-956bd195999c\"},{\"id\":\"692b8654-4dfe-42ea-b17d-79a502e0095e\"},{\"id\":\"a281053d-c81f-49d9-8421-c5a0395b25e9\"},{\"id\":\"a6a8c2d9-53af-457a-b644-aca04ff542fe\"},{\"id\":\"0b48aa64-903d-43b7-b040-b13f39e60771\"},{\"id\":\"94b17a24-127b-4035-a11c-ba4aa1ec3516\"},{\"id\":\"95d2ddd8-09ca-4f5d-8d71-31d5a22b0bca\"},{\"id\":\"bcebeb5b-f704-4924-ad53-1495b8115a46\"},{\"id\":\"a48ecf9b-4f6a-48bf-9b95-30fc60d1db03\"},{\"id\":\"89a143b3-289a-42f7-acbd-1ac151ffbdfa\"},{\"id\":\"3ee0ecbf-4220-4cf8-b8e4-d154065bbdae\"},{\"id\":\"639d3179-7609-483e-af9a-8e2d6b297442\"},{\"id\":\"4100f038-b096-44a7-a1a2-b12a217f3624\"},{\"id\":\"17c9e46e-fcc7-4cf5-9b8a-199a184e2f00\"},{\"id\":\"c4bb5915-2ec2-4814-935e-e6d766731571\"},{\"id\":\"b9f443c8-8512-4c26-9827-e87bfd5608fb\"},{\"id\":\"f65b7286-1f83-4282-9081-1628e26a41a8\"},{\"id\":\"488f95fa-7894-4b7b-b5be-06aec75f3aa7\"}],\"cells\":{\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"Date\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Food\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":\"Amount (g)\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":\"Calories\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":\"Protein (g)\"},\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Notes\"},\"f947ca25-6593-4454-82d2-2750109ecf70:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"2026-11-28\"},\"f947ca25-6593-4454-82d2-2750109ecf70:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Blueberry breakfast\"},\"f947ca25-6593-4454-82d2-2750109ecf70:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":310},\"f947ca25-6593-4454-82d2-2750109ecf70:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":371},\"f947ca25-6593-4454-82d2-2750109ecf70:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":23},\"f947ca25-6593-4454-82d2-2750109ecf70:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Breakfast\"},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"2026-11-28\"},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Lentil bowl\"},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":210},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":216},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":17},\"b0d22ded-f308-49a8-a84d-e9c4f9107985:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Lunch\"},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"2026-11-27\"},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Salmon rice bowl\"},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":350},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":558},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":35},\"06ae9da3-8721-4a22-82d4-00f703ab9a92:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Dinner\"},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:8a3d4870-142f-47b6-abc8-976e1e6366b1\":{\"value\":\"2026-11-27\"},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:b1f5530e-19e1-405f-87b5-fa41e313b2f8\":{\"value\":\"Greek yogurt\"},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:da32b481-b665-4f44-9c2e-2348fbb5baab\":{\"value\":170},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:01c76aed-e49e-40c2-8e07-273ce9041b2d\":{\"value\":100},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:7165d5f0-ad53-4f92-b537-fb31a1b81407\":{\"value\":17},\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4:e631e1dc-7a03-4960-b15b-2ab00a399a8c\":{\"value\":\"Snack\"}},\"groups\":[],\"validations\":[]},{\"id\":\"8aa287d7-8bdd-4830-a663-405003632404\",\"name\":\"Notebook\",\"color\":\"#307867\",\"columns\":[{\"id\":\"fd9d36fc-5528-4da6-843c-aee410efbe3b\",\"label\":\"A\",\"width\":145},{\"id\":\"2fbb376c-ace3-4614-b831-f3ce6774444f\",\"label\":\"B\",\"width\":145},{\"id\":\"9fca2e30-4984-42eb-9a3b-b77c786af740\",\"label\":\"C\",\"width\":145},{\"id\":\"808fd187-bc3d-4241-8df7-16828b1d9af6\",\"label\":\"D\",\"width\":145},{\"id\":\"d170cd5e-ca14-4d31-94b5-592d5af01420\",\"label\":\"E\",\"width\":145},{\"id\":\"72b57c57-1f06-460c-824d-2645838ce1f7\",\"label\":\"F\",\"width\":145},{\"id\":\"b7f3580d-7ec6-41f6-9ae3-275d96a09dc7\",\"label\":\"G\",\"width\":145},{\"id\":\"86d82317-616a-4ee2-a5d6-a9cdc7e453bf\",\"label\":\"H\",\"width\":145},{\"id\":\"e272aa32-0750-456c-8544-c29c50b6bba9\",\"label\":\"I\",\"width\":145},{\"id\":\"db5472f8-0510-4091-9c93-3a0ccbaec7a7\",\"label\":\"J\",\"width\":145},{\"id\":\"e847fd64-9125-4607-85e5-4c5479f38dca\",\"label\":\"K\",\"width\":145},{\"id\":\"6788a576-1b29-421a-a8af-d49cfb6fa047\",\"label\":\"L\",\"width\":145},{\"id\":\"a65f4889-2a90-4a24-839b-f60f61d74c35\",\"label\":\"M\",\"width\":145},{\"id\":\"4f02b266-0afa-460a-b80c-5a9db893a71e\",\"label\":\"N\",\"width\":145},{\"id\":\"6b6e027e-f112-4b2d-aeb2-37638d8c2268\",\"label\":\"O\",\"width\":145},{\"id\":\"44209c0d-9f65-42b5-b908-ca31a4d6ac3a\",\"label\":\"P\",\"width\":145}],\"rows\":[{\"id\":\"e1c1cee8-e634-4598-87fb-1aa962a10c29\"},{\"id\":\"2fd1ae94-f1d6-41a4-aff0-8e536bbe5a11\"},{\"id\":\"22e69c85-292e-4b82-bf13-ed818333bcda\"},{\"id\":\"145ec4c2-301b-4be8-ae53-edad1fdda5f7\"},{\"id\":\"9e2bb154-703a-4219-aeb1-f3808ba4b936\"},{\"id\":\"cfc6c240-7013-47c5-9b73-93fbf5c78059\"},{\"id\":\"e709142f-7448-4f37-9434-8757a36c395a\"},{\"id\":\"2c60ccf3-2251-4b4f-907d-7ef6e2e8898f\"},{\"id\":\"84d2bb6d-ff62-4908-9314-f86e746d715e\"},{\"id\":\"85bcec78-34fe-4447-a44f-c0f4ff8fcd5f\"},{\"id\":\"6e5788ca-023e-4273-b0df-113da18980c1\"},{\"id\":\"e8e5fba9-d4a5-4203-a072-ae851492218d\"},{\"id\":\"5736cdaf-2b53-40e3-afa6-4b4165ea753b\"},{\"id\":\"f8d32e75-323f-4784-8f4a-94c4c95c6ddc\"},{\"id\":\"a4b01629-b616-4c92-8fbc-9400108ac70f\"},{\"id\":\"52895bde-bfb6-446d-bf01-3b8b2a5116d2\"},{\"id\":\"d9208a21-9c25-4513-82e3-fef5bba26997\"},{\"id\":\"b310035d-c713-40d5-8b6e-901f29a226fd\"},{\"id\":\"f284e8e0-0137-4a2d-b2f0-141413c30506\"},{\"id\":\"780418f3-3867-46b6-85aa-33c2fac9e837\"},{\"id\":\"2962342b-66ce-4cf6-85d5-f0803e7b0142\"},{\"id\":\"e2c8a224-3480-41ee-b4e7-284b0c94ed3a\"},{\"id\":\"00875aa8-ac41-49bc-a3cb-651dbfee6249\"},{\"id\":\"83c32b4f-bff2-45da-8a89-4b77cbcd9247\"},{\"id\":\"7d5ff6b9-e143-49d5-b204-b3b3d47a21db\"},{\"id\":\"7d7544bf-10f2-4997-b389-1abc2933663a\"},{\"id\":\"befc0a04-bf08-45ee-aba7-e65264063331\"},{\"id\":\"aab89bb9-352e-44a7-9df1-3dc965c32267\"},{\"id\":\"384f4d51-5191-4d0c-a7c9-75f61f26d28c\"},{\"id\":\"57f73438-3e6a-41c2-9300-b953c76cca3b\"},{\"id\":\"489e6ccd-0733-4d5a-972d-39e87a30c2bf\"},{\"id\":\"c3c56937-22da-4cd4-8500-c1534cf68cf8\"},{\"id\":\"961490f8-c5bb-4a51-b035-e089167ef976\"},{\"id\":\"f46f4fde-87e6-47ae-863f-d1479be99d17\"},{\"id\":\"ef6d759c-97cf-4879-9ae4-f2ee0d0d13bf\"},{\"id\":\"4f65f263-dfaf-4b9c-a8a9-0754edeec8db\"},{\"id\":\"936d6e55-1af7-4a9e-b056-3d9fdb77a09d\"},{\"id\":\"7c5b406f-8525-4117-862f-903786d3dfc3\"},{\"id\":\"c2a88439-7773-4309-a856-1269a7975cde\"},{\"id\":\"4a26406b-b6fb-4400-9eb2-2f7709731c39\"},{\"id\":\"f7707b2e-d1f2-40d6-baa7-b5e406a97ca7\"},{\"id\":\"79d629d9-e6a7-4d20-8236-014469709caf\"},{\"id\":\"d360e5d6-0cfc-402b-8741-dfb042a4ccbd\"},{\"id\":\"37591dc1-5779-4912-8ac6-976f392bb243\"},{\"id\":\"1f2996e4-4c00-486a-a279-7bfcbda23147\"},{\"id\":\"2e2b7b9b-afb6-448f-b73d-49cb9be74947\"},{\"id\":\"9d7a30df-8a79-44d8-a897-39311de74ee0\"},{\"id\":\"2e587629-29be-4731-bc6d-de1b76b4f8bf\"},{\"id\":\"61a90e95-4d8a-4f05-8680-489d116c05ec\"},{\"id\":\"f2de7e06-5f44-4809-aace-20fef80d71b0\"},{\"id\":\"86eb22f3-1a67-4057-82bc-4fafd294ab34\"},{\"id\":\"1aeed981-9789-4454-a9b1-658e27ee5037\"},{\"id\":\"38254022-d928-4130-8735-4f719005243e\"},{\"id\":\"99cf8f67-116e-48da-902b-5f8c49c7f8ef\"},{\"id\":\"27596e55-0af5-45e3-8833-9325af47cb0a\"},{\"id\":\"f532ec3f-2296-4083-85cb-8af85aa0d075\"},{\"id\":\"f4dcd731-e23a-48eb-af9a-77d4a5bf7d1c\"},{\"id\":\"757f65ea-c8f2-450c-8d2c-0d11643bd71e\"},{\"id\":\"4b634aea-6d8e-41e6-b6fb-775984457086\"},{\"id\":\"af2bd991-65fb-49f5-8ffa-8845c29516e3\"},{\"id\":\"ef22c0c8-a401-4f45-b7ad-1d04d1657ae9\"},{\"id\":\"ff59d142-b049-448b-8bd7-b9f42761cc63\"},{\"id\":\"af663b92-7b30-4d30-9f39-e9a7d5710644\"},{\"id\":\"e7550666-d87b-45e1-8fcc-6a802e95bf54\"},{\"id\":\"7cd2d2e3-e2ca-414b-948a-07d83196303c\"},{\"id\":\"df6c963c-eca1-42d9-aa08-f58518466ab0\"},{\"id\":\"4cc1db5a-7f65-43cd-b292-b62e2cd20b6b\"},{\"id\":\"5be1394c-2e6d-40cb-96fe-2e9364624f71\"},{\"id\":\"b66cc0db-7081-4609-b38b-4892900df19e\"},{\"id\":\"380741e9-f7d9-4c73-af77-3caacbb95123\"},{\"id\":\"5e751623-30d9-451e-8fe3-f94dc279f958\"},{\"id\":\"2b65bbc6-c859-4e56-8bc5-80a4b0153e96\"},{\"id\":\"9cf58d3f-feab-4cc8-b557-3fcc785a3d6f\"},{\"id\":\"a94fb3a0-4bec-4eb0-bf08-ad701bfd1de8\"},{\"id\":\"4a2f176e-f3bf-4fb4-b931-f480e785a99c\"},{\"id\":\"74928ad9-0ca2-41e5-8b21-40b8fddcd895\"},{\"id\":\"b3a59022-faa5-454e-bb6d-66fc49fce11c\"},{\"id\":\"460689a7-4505-450e-93b1-e7b7b82e011b\"},{\"id\":\"1712d0e2-9683-4d49-b1fa-e64a9b2dcc99\"},{\"id\":\"b6e334e2-4edb-472c-b28a-f60798b1beb5\"},{\"id\":\"16307184-6614-4fa6-a6e5-02aecec891ab\"},{\"id\":\"2b3c7a19-e7c1-4fe0-ae8a-c72a95cac541\"},{\"id\":\"dcbfda62-ea76-44d4-9474-5f69fb467b1c\"},{\"id\":\"fea39922-2624-41d2-85ad-a0ac480ced60\"},{\"id\":\"30673133-ecd8-495b-bd33-45a472975b02\"},{\"id\":\"3508a9e8-caec-467e-9f0c-5be2313ad5bc\"},{\"id\":\"7279f0c4-72d8-4725-8da1-61606e4b354e\"},{\"id\":\"7f63aad4-3c45-4a4f-8523-9759d1bca362\"},{\"id\":\"c0dab2e1-a7e7-4ac4-a28b-963120243766\"},{\"id\":\"13e87119-3cfd-43a2-bf1b-5ec16b2e359c\"},{\"id\":\"18807947-d2df-45cd-bd6b-53063f1708c3\"},{\"id\":\"fdf7429e-5467-481d-9af7-dca53ed2ccce\"},{\"id\":\"ac93fdbe-52a4-499f-b635-717ae603f95d\"},{\"id\":\"85514955-321c-4e91-bf9f-5c026ecab210\"},{\"id\":\"a619ea0f-53cb-447e-bc13-2e1f1b53401b\"},{\"id\":\"85c55c44-d6c2-41fd-9ea4-bce982e755bd\"},{\"id\":\"b5211adb-2d9f-41ba-95dd-e6ee3ea6f589\"},{\"id\":\"2af89881-3f1f-4189-a825-c349e5a6d75d\"},{\"id\":\"cfd3fb3a-6d25-4465-a8e4-88f939aa1790\"},{\"id\":\"62ae4ce7-7b01-43ff-af8f-3cbdba2a4050\"}],\"cells\":{\"e1c1cee8-e634-4598-87fb-1aa962a10c29:fd9d36fc-5528-4da6-843c-aee410efbe3b\":{\"format\":{\"bold\":true},\"value\":\"A little room to think.\"},\"22e69c85-292e-4b82-bf13-ed818333bcda:fd9d36fc-5528-4da6-843c-aee410efbe3b\":{\"value\":\"Freeform cells, independent tables, and your own formulas.\"},\"9e2bb154-703a-4219-aeb1-f3808ba4b936:fd9d36fc-5528-4da6-843c-aee410efbe3b\":{\"original\":\"=SUM(DailyLog[Calories])\",\"formula\":{\"kind\":\"call\",\"name\":\"SUM\",\"args\":[{\"kind\":\"structured\",\"table\":\"3558988a-a6b2-4ffd-a1d9-8c06c8cf3878\",\"columns\":[\"4616f326-8605-49c6-8289-53bcde02933a\"],\"mode\":\"data\",\"implicit\":false}]},\"spillHint\":false}},\"groups\":[],\"validations\":[]},{\"id\":\"0ae30585-482b-465a-852c-76f5cadd4624\",\"name\":\"Units\",\"color\":\"#307867\",\"columns\":[{\"id\":\"caf6e1ad-553e-4ee2-a823-eeb246e58706\",\"label\":\"A\",\"width\":145},{\"id\":\"8b77149b-7299-446c-b39d-30e7b4750e14\",\"label\":\"B\",\"width\":145},{\"id\":\"a43bc019-a9e6-4d11-98e6-58311bcd6131\",\"label\":\"C\",\"width\":145},{\"id\":\"c3b3696c-29c5-474d-af98-c89fe7fd5b4a\",\"label\":\"D\",\"width\":145},{\"id\":\"0af6997b-8ce0-4310-9af1-47982675537d\",\"label\":\"E\",\"width\":145},{\"id\":\"5f5cd3ad-0470-47c8-bf62-111c1dbddcb6\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"9b98b94d-3110-4b79-8fc3-f7f952655339\"},{\"id\":\"9d9f26cd-632a-48ca-9097-22a724625230\"},{\"id\":\"4c2d6211-568e-48ec-a2bb-daeed6c12858\"},{\"id\":\"dfdaf1e9-9133-4949-8664-9a8610783fae\"},{\"id\":\"e8d002d9-2bc5-4ff3-9c65-99d8d44355af\"},{\"id\":\"9d83fce3-7c3d-42ce-8f05-670de938a5e9\"},{\"id\":\"16fc2f0d-2b3e-4597-a339-29317db46d93\"},{\"id\":\"8645032c-5109-48fa-9f4c-4714bb0dbee9\"},{\"id\":\"db9cb512-8195-45cf-aa95-0d5a161f2488\"},{\"id\":\"1c7a666e-5612-4459-b2c1-a669d208e2eb\"},{\"id\":\"7aa44b8d-f909-475e-97a0-e4a9d397800a\"},{\"id\":\"7da8cf3f-ebd5-4248-94ce-eb17f469b19c\"},{\"id\":\"1385c188-801d-42c3-a8b1-2676fc84e2ab\"},{\"id\":\"f3281fac-6d03-457f-815d-bdd4446be639\"},{\"id\":\"dc7e3e27-f8a6-415c-9b94-2954df95e3a4\"},{\"id\":\"a56a1514-6813-4cff-bd07-e7df8dec7d2b\"},{\"id\":\"d92b5341-668d-407c-ba9e-0e9c51d26677\"},{\"id\":\"8f13dd5b-8538-4562-845d-4155f07e51fc\"},{\"id\":\"39509e98-0ad8-4f65-b3f3-25faacf54a5c\"},{\"id\":\"6d4895d0-8b0c-4522-9eab-897cccb0f9f2\"}],\"cells\":{\"9b98b94d-3110-4b79-8fc3-f7f952655339:caf6e1ad-553e-4ee2-a823-eeb246e58706\":{\"value\":\"Unit\"},\"9b98b94d-3110-4b79-8fc3-f7f952655339:8b77149b-7299-446c-b39d-30e7b4750e14\":{\"value\":\"Grams\"},\"9d9f26cd-632a-48ca-9097-22a724625230:caf6e1ad-553e-4ee2-a823-eeb246e58706\":{\"value\":\"g\"},\"9d9f26cd-632a-48ca-9097-22a724625230:8b77149b-7299-446c-b39d-30e7b4750e14\":{\"value\":1},\"4c2d6211-568e-48ec-a2bb-daeed6c12858:caf6e1ad-553e-4ee2-a823-eeb246e58706\":{\"value\":\"tbsp\"},\"4c2d6211-568e-48ec-a2bb-daeed6c12858:8b77149b-7299-446c-b39d-30e7b4750e14\":{\"value\":14},\"dfdaf1e9-9133-4949-8664-9a8610783fae:caf6e1ad-553e-4ee2-a823-eeb246e58706\":{\"value\":\"cup\"},\"dfdaf1e9-9133-4949-8664-9a8610783fae:8b77149b-7299-446c-b39d-30e7b4750e14\":{\"value\":240}},\"groups\":[],\"validations\":[],\"supporting\":true},{\"id\":\"ebb0c283-fa4d-4125-a949-8989a2658dc1\",\"name\":\"Food groups\",\"color\":\"#307867\",\"columns\":[{\"id\":\"93566a49-65f5-4669-a7da-37be1bc7e006\",\"label\":\"A\",\"width\":145},{\"id\":\"415a2389-c5d7-46b9-94d1-511f359a995f\",\"label\":\"B\",\"width\":145},{\"id\":\"bd27b021-ffd7-409e-bdea-6d0305bfb2b3\",\"label\":\"C\",\"width\":145},{\"id\":\"8922cd5c-0c74-4fe1-9e7f-e85fa897c554\",\"label\":\"D\",\"width\":145},{\"id\":\"7dd9d597-48b7-4207-a95b-1070b079ddeb\",\"label\":\"E\",\"width\":145},{\"id\":\"1b2b42bf-4465-4854-a1ca-a71a39dbca92\",\"label\":\"F\",\"width\":145}],\"rows\":[{\"id\":\"6b63c0d2-d666-4cbc-a301-112c5bb435dc\"},{\"id\":\"3dc9a2b5-77b1-4b75-9fa0-e5c290ae27d5\"},{\"id\":\"f06f8d0a-3797-4828-b2b6-13e8080148a5\"},{\"id\":\"706d2d4d-d8ee-46cb-a7e3-90562e66167d\"},{\"id\":\"e718ae53-0c52-40a4-ac3c-ee077048e270\"},{\"id\":\"4b85756c-1db4-4b40-947f-dc10734fc55a\"},{\"id\":\"7fc07f4b-29fa-4f7c-bdda-adbc95a181ef\"},{\"id\":\"6ed11280-afa5-4fef-8b24-8f3bd7fba49c\"},{\"id\":\"bae7654b-a616-4409-a559-a181c3dc22b7\"},{\"id\":\"333e7306-86cd-4ecc-8fe9-6a7937b6bf24\"},{\"id\":\"3e90e024-f1fe-432d-ad97-8495c872c0d7\"},{\"id\":\"d8749af5-3aaf-4357-8fd7-58940a3aa01f\"},{\"id\":\"ac8340d2-d447-40e0-af28-73e130266b3f\"},{\"id\":\"356129c5-a6f8-47f3-ad03-5b7641d49500\"},{\"id\":\"9324e1f0-2a03-4996-b32b-f607f4fb615f\"},{\"id\":\"8c312fde-c789-4de6-aa50-0a4b804b82d7\"},{\"id\":\"41b39a9b-4607-46f6-9900-aa433020d5bf\"},{\"id\":\"ae57a6a1-fc77-42ac-8750-6298b0350110\"},{\"id\":\"e0744197-7040-4406-a76f-0014c472c769\"},{\"id\":\"094d3942-1da1-4400-8b49-3087148baf08\"}],\"cells\":{\"6b63c0d2-d666-4cbc-a301-112c5bb435dc:93566a49-65f5-4669-a7da-37be1bc7e006\":{\"value\":\"Group\"},\"6b63c0d2-d666-4cbc-a301-112c5bb435dc:415a2389-c5d7-46b9-94d1-511f359a995f\":{\"value\":\"Example\"},\"3dc9a2b5-77b1-4b75-9fa0-e5c290ae27d5:93566a49-65f5-4669-a7da-37be1bc7e006\":{\"value\":\"Grains\"},\"3dc9a2b5-77b1-4b75-9fa0-e5c290ae27d5:415a2389-c5d7-46b9-94d1-511f359a995f\":{\"value\":\"Rolled oats\"},\"f06f8d0a-3797-4828-b2b6-13e8080148a5:93566a49-65f5-4669-a7da-37be1bc7e006\":{\"value\":\"Protein\"},\"f06f8d0a-3797-4828-b2b6-13e8080148a5:415a2389-c5d7-46b9-94d1-511f359a995f\":{\"value\":\"Tofu\"},\"706d2d4d-d8ee-46cb-a7e3-90562e66167d:93566a49-65f5-4669-a7da-37be1bc7e006\":{\"value\":\"Vegetables\"},\"706d2d4d-d8ee-46cb-a7e3-90562e66167d:415a2389-c5d7-46b9-94d1-511f359a995f\":{\"value\":\"Baby spinach\"}},\"groups\":[],\"validations\":[],\"supporting\":true}],\"tables\":[{\"id\":\"950ab58a-b03d-41cd-af02-e9ce3851f221\",\"name\":\"Ingredients\",\"sheet\":\"52c2c0b1-f8f3-4746-819a-0acac4db2f3b\",\"header\":\"850d1a94-a0a4-4c19-bb5d-960ff483059e\",\"columns\":[{\"id\":\"92316cb7-7517-4810-a9b8-439252bcf27c\",\"name\":\"Ingredient\",\"column\":\"04d99826-fcc0-4241-bf70-29f79e67d959\"},{\"id\":\"2f66f9bc-a839-49ae-ae01-b64cf0fca913\",\"name\":\"Serving (g)\",\"column\":\"acfc5a8c-75dc-49a5-9260-8a9ab9e784d2\"},{\"id\":\"162e4623-9ada-4534-97ac-b2c884bb6c8c\",\"name\":\"Calories (kcal)\",\"column\":\"7d9bc5cd-b398-40c7-a58e-abdb523c0bfc\"},{\"id\":\"dd4f2a62-508c-4718-acab-078e39ea2c74\",\"name\":\"Protein (g)\",\"column\":\"337032c6-ab7b-47f2-814f-789ce350841e\"},{\"id\":\"cf24db43-223d-4d03-8b74-e9f33e3a258d\",\"name\":\"Conversion Unit\",\"column\":\"16a1a68c-0c67-4573-9040-d062fc009b4b\"},{\"id\":\"5751a6fb-94cf-43af-8b00-3babcaa548b1\",\"name\":\"Calories per g\",\"column\":\"83827a0d-a076-4026-940b-3d9903034f2f\"}],\"rows\":[\"1f9118d8-0455-4d51-bd70-24bc2d2c50a1\",\"3e7cbd07-2332-4340-b49e-16ef51e53a16\",\"2a9b5aa5-0ce3-4284-b85e-1da2b53fef92\",\"80d1d3b6-cd82-4294-9db5-a215bafd0993\",\"fb1d4dfc-6577-481a-9936-a738dfa75b12\",\"0108ce13-04e8-4cd6-8706-1c31f621eda0\",\"5796589b-c2dd-4a49-b130-be70eb616743\",\"9c7cbc5e-a256-405c-b2cb-7e8ceaafbd27\",\"9ae5472c-073c-4869-bf12-176a7d17cd0c\",\"d4de18c3-04e0-44a4-a2cc-a6ecb0294e96\",\"4aa9b0f1-5f8d-4203-9c8f-64afc61d094c\",\"be8db61a-30c5-4428-b9b0-7b69c2c95b4e\",\"55613d43-7b30-48b0-b203-6cf0e72a1b21\",\"45077d13-cdf5-4692-9748-161de02dad1b\",\"21adec61-6536-4ef5-94fd-1ceebbc5cda9\"]},{\"id\":\"2978a5c0-9ff6-43b2-9679-5f7561faf383\",\"name\":\"Meals\",\"sheet\":\"35f5b082-6b1d-4070-bb6e-2077ba277ce5\",\"header\":\"c1738485-35d4-4860-ba12-f516b2bf0c42\",\"columns\":[{\"id\":\"c908b51c-10b2-4a52-9c9d-7c3838341479\",\"name\":\"Meal\",\"column\":\"eecd735a-5b37-4cbe-ade6-7947b02f966e\"},{\"id\":\"e44c314a-0ed4-4b23-b039-db2341e7276b\",\"name\":\"Ingredient\",\"column\":\"6f9f831a-fcd9-4954-974c-d00865289dda\"},{\"id\":\"7d213008-5ffd-4814-bc4d-eefe04f59059\",\"name\":\"Amount (g)\",\"column\":\"3b675172-ec21-4cba-8668-7ae170621830\"},{\"id\":\"fab2085e-e324-45df-93ac-cd92c25389df\",\"name\":\"Calories\",\"column\":\"25745482-d0ec-41b4-a66d-ac3dfae96af3\"},{\"id\":\"fa4ec2e9-80dd-4afa-a241-8a844f5fe507\",\"name\":\"Notes\",\"column\":\"138626b2-40e1-4f98-b0c5-7d28c3846769\"}],\"rows\":[\"9fc4f2ea-7bb6-4fdd-b636-27bc77ca5358\",\"170cffe1-974d-477c-9f2d-112fdb101a6e\",\"32e195f2-fdde-4e54-82d3-54ccf5b084ef\",\"6c3de42d-ab40-4453-9913-443341e7d5dd\",\"670dd781-cfe8-4a66-8fc6-9c317ac305b8\",\"b975da70-df79-4997-9f30-e745932521f9\"]},{\"id\":\"12dc470c-3d5a-4842-930c-cafecf28092d\",\"name\":\"Master\",\"sheet\":\"28cd1693-9497-4d38-bb49-a7fb49a7bb6c\",\"header\":\"93ee1eef-ff52-47aa-ae41-6ed4ac9273b6\",\"columns\":[{\"id\":\"b9b1cb4b-6184-4545-8d46-5a1145371c20\",\"name\":\"Date\",\"column\":\"8a3d4870-142f-47b6-abc8-976e1e6366b1\"},{\"id\":\"b0909d54-7c96-4d3b-96a2-7b85808d702e\",\"name\":\"Food\",\"column\":\"b1f5530e-19e1-405f-87b5-fa41e313b2f8\"},{\"id\":\"864aa3d6-cf85-4f46-8128-38197ccf8fe9\",\"name\":\"Amount (g)\",\"column\":\"da32b481-b665-4f44-9c2e-2348fbb5baab\"},{\"id\":\"24886d66-f537-4423-9537-12d412e5dc77\",\"name\":\"Calories\",\"column\":\"01c76aed-e49e-40c2-8e07-273ce9041b2d\"},{\"id\":\"c7b1af46-4f2e-454e-99c3-60fdc2d31555\",\"name\":\"Protein (g)\",\"column\":\"7165d5f0-ad53-4f92-b537-fb31a1b81407\"},{\"id\":\"6f0a8c9f-49ca-4743-976a-e764824a2f84\",\"name\":\"Notes\",\"column\":\"e631e1dc-7a03-4960-b15b-2ab00a399a8c\"}],\"rows\":[\"f947ca25-6593-4454-82d2-2750109ecf70\",\"b0d22ded-f308-49a8-a84d-e9c4f9107985\",\"06ae9da3-8721-4a22-82d4-00f703ab9a92\",\"c2cbc719-7010-49d9-9f07-3acf18f1ffe4\"]},{\"id\":\"b433731f-a185-4f4c-af48-1c357b253a7c\",\"name\":\"Units\",\"sheet\":\"0ae30585-482b-465a-852c-76f5cadd4624\",\"header\":\"9b98b94d-3110-4b79-8fc3-f7f952655339\",\"columns\":[{\"id\":\"cfd1b257-6429-44b7-80dc-7c1bdb113a5f\",\"name\":\"Unit\",\"column\":\"caf6e1ad-553e-4ee2-a823-eeb246e58706\"},{\"id\":\"26b305f7-e4ec-40af-9504-476f07c2a5e1\",\"name\":\"Grams\",\"column\":\"8b77149b-7299-446c-b39d-30e7b4750e14\"}],\"rows\":[\"9d9f26cd-632a-48ca-9097-22a724625230\",\"4c2d6211-568e-48ec-a2bb-daeed6c12858\",\"dfdaf1e9-9133-4949-8664-9a8610783fae\"]},{\"id\":\"2a2108d3-548d-4496-9881-714226c65155\",\"name\":\"FoodGroups\",\"sheet\":\"ebb0c283-fa4d-4125-a949-8989a2658dc1\",\"header\":\"6b63c0d2-d666-4cbc-a301-112c5bb435dc\",\"columns\":[{\"id\":\"a1cdefc9-2927-479a-a814-59d655917d84\",\"name\":\"Group\",\"column\":\"93566a49-65f5-4669-a7da-37be1bc7e006\"},{\"id\":\"9e09cf3a-f296-4268-a689-b4679a8659eb\",\"name\":\"Example\",\"column\":\"415a2389-c5d7-46b9-94d1-511f359a995f\"}],\"rows\":[\"3dc9a2b5-77b1-4b75-9fa0-e5c290ae27d5\",\"f06f8d0a-3797-4828-b2b6-13e8080148a5\",\"706d2d4d-d8ee-46cb-a7e3-90562e66167d\"]}],\"names\":[],\"pickerSources\":{},\"tableActivity\":{\"950ab58a-b03d-41cd-af02-e9ce3851f221\":{\"visits\":1}}}"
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
      - alert [ref=e755]: Synthetic preservation failure
      - paragraph [ref=e756]: No success receipt was recorded. No production data was accessed or changed.
    - button "Return and retry" [ref=e758] [cursor=pointer]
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
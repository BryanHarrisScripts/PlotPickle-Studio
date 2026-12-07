# WC-09: exact approved-original readback

Use the existing read-only `studio_get_approved_image` tool. A bound Story Vault still takes priority. If there is no Vault binding, return a PNG only after checking the exact saved PPF, matching the shot address and current creator approval, verifying native Save and Lock, checking SHA-256 and byte count, and decoding the original. Never substitute a thumbnail or a different candidate. A later unlock or flag invalidates the native path.

The signed-in release candidate passed all eight acceptance criteria on a fictional disposable story, including byte-for-byte retrieval, stale/unapproved/superseded rejection, and independent Save→Lock readback after reopening. The worker regression suite also covers missing/corrupt media, account isolation, conflicting bindings, and concurrent changes. Production does not include the test app or fixture.

Hosted source: `4a85fbfa1e0479d596be4c988d1e3ea73a94f712`, version-only successor of the accepted resolver `d7f41acab1942fdc6c21da9608db2fd404f547d0`. No OAuth, project, storage schema, or timeline changes. Rollback: prior private plugin 2.0.93, hosted Sites revision 86, and the verified 2.0.93 ZIP.

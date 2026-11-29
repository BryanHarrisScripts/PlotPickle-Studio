import copy
import unittest
from story_version import story_version, from_core, from_catalog, from_state

class StoryVersionTests(unittest.TestCase):
    def test_format(self):
        self.assertEqual(story_version(60,91),"2.0.r60.sr91")
        self.assertEqual(story_version(61,91),"2.0.r61.sr91")
        self.assertEqual(story_version(62,92),"2.0.r62.sr92")
        self.assertEqual(story_version(0,0),"2.0.r0.sr0")
    def test_invalid(self):
        for x in (None,True,False,-1,1.5,60.0,"60",9007199254740992):
            self.assertIsNone(story_version(x,91))
            self.assertIsNone(story_version(60,x))
    def test_core_and_state(self):
        project={"id":"synthetic","sourceRevision":91,"ppfSha256":"synthetic"}
        core={"studioRevision":60,"version":"2.0.61","project":project}
        state={"revision":60,"project":project,"timeline":{"revision":48}}
        before=copy.deepcopy((core,state))
        self.assertEqual(from_core(core),"2.0.r60.sr91")
        self.assertEqual(from_state(state),"2.0.r60.sr91")
        self.assertEqual((core,state),before)
        self.assertIsNone(from_core({"studioRevision":60,"project":None}))
        self.assertIsNone(from_state({"project":project,"timeline":{"revision":48}}))
    def test_catalog(self):
        a={"catalogId":"synthetic-a","projectId":"synthetic","studioRevision":60,"sourceRevision":91}
        b={**a,"catalogId":"synthetic-b","studioRevision":48,"sourceRevision":17}
        self.assertEqual(from_catalog(a),"2.0.r60.sr91")
        self.assertEqual(from_catalog(b),"2.0.r48.sr17")
        self.assertIsNone(from_catalog({**a,"entryType":"source-reference"}))
        self.assertIsNone(from_catalog({**a,"readiness":"needs-import"}))
        self.assertIsNone(from_catalog({"sourceRevision":91}))
        self.assertIsNone(from_catalog({**a,"sourceRevision":None}))
if __name__=="__main__": unittest.main()

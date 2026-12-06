import unittest

import sync_official_federal_programs


class OfficialProgramSyncResultTests(unittest.TestCase):
    def test_success_requires_every_attempted_program_to_be_verified(self):
        all_downloads_verified = getattr(sync_official_federal_programs, "all_downloads_verified", None)
        self.assertTrue(callable(all_downloads_verified), "sync must expose its all-downloads success rule")
        self.assertTrue(all_downloads_verified(attempted=23, verified=23))
        self.assertFalse(all_downloads_verified(attempted=23, verified=22))
        self.assertFalse(all_downloads_verified(attempted=23, verified=0))
        self.assertFalse(all_downloads_verified(attempted=0, verified=0))


if __name__ == "__main__":
    unittest.main()

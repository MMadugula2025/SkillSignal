import unittest
from fetch_jobs import INTERN, build, categorize, parse

CO = [{"name": "Acme", "source": "greenhouse", "board": "acme"}]


class Tests(unittest.TestCase):
    def test_intern_matching(self):
        self.assertTrue(INTERN.search("Software Engineer Intern"))
        self.assertFalse(INTERN.search("Internal Tools Engineer"))
        self.assertFalse(INTERN.search("International Sales Lead"))

    def test_categories(self):
        self.assertIn("Data engineering", categorize("Data Engineer Intern"))
        self.assertEqual(categorize("Marketing Intern"), ["Marketing"])
        self.assertEqual(categorize("Product Manager Intern"), ["Product management"])
        self.assertEqual(categorize("Culinary Intern"), ["Other"])
        self.assertTrue(INTERN.search("2027 Summer Analyst"))

    def test_parsers(self):
        self.assertEqual(parse("lever", [{"id": "a", "text": "T", "hostedUrl": "u"}]),
                         [("a", "T", None, "u", None, "")])
        self.assertEqual(parse("ashby", {"jobs": [{"title": "T", "jobUrl": "u", "isListed": False}]}), [])

    def test_new_tag_and_failed_request(self):
        one = build(CO, {}, lambda c: [(1, "Data Intern", "Austin", "u")], "t1")
        self.assertIsNone(one["jobs"][0]["firstSeen"])
        two = build(CO, one, lambda c: [(1, "Data Intern", "Austin", "u"),
                                        (2, "ML Intern", None, "v")], "t2")
        self.assertEqual({j["firstSeen"] for j in two["jobs"]}, {None, "t2"})

        def broken(_):
            raise OSError("timeout")

        self.assertEqual(len(build(CO, two, broken, "t3")["jobs"]), 2)


if __name__ == "__main__":
    unittest.main()

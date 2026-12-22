#!/usr/bin/env python3
"""Self-tests for scripts/check_library.py.

Run with:
    python3 -m unittest discover -s scripts -p "test_*.py" -v

Uses only the Python standard library.
"""

import unittest
from pathlib import Path

import check_library as cl


def make_units(text):
    return cl.build_units(text.split("\n"), 1)


def run_check(text, checker):
    report = cl.Report()
    units = make_units(text)
    path = Path("test-guide.md")
    if checker in (cl.scan_call_wording, cl.scan_help_wording):
        checker(units, [], path, report)
    else:
        checker(units, path, report)
    return report.errors


class CallWordingTests(unittest.TestCase):
    def test_direct_call_is_flagged(self):
        errors = run_check("Call 911 now.", cl.scan_call_wording)
        self.assertEqual(len(errors), 1)

    def test_no_help_and_negated_call_pass(self):
        text = "There is no way to call anyone.\nDo not call emergency services.\n"
        errors = run_check(text, cl.scan_call_wording)
        self.assertEqual(errors, [])


class HelpWordingTests(unittest.TestCase):
    def test_unqualified_outside_help_is_flagged(self):
        text = (
            "Get medical care fast.\n"
            "Get skilled help.\n"
            "Report to authorities.\n"
            "Contact health services.\n"
            "Wait for officials to arrive.\n"
        )
        errors = run_check(text, cl.scan_help_wording)
        self.assertGreaterEqual(len(errors), 5)

    def test_qualified_and_negated_help_passes(self):
        text = (
            "Get skilled help if one is already nearby.\n"
            "Ask a clinician first if one is already nearby.\n"
            "Get skilled help if one is within reach.\n"
            "Do not report to authorities.\n"
        )
        errors = run_check(text, cl.scan_help_wording)
        self.assertEqual(errors, [])

    def test_warning_about_waiting_passes_but_wait_order_fails(self):
        warning = "The card makes you wait for outside help. Never wait. Start now."
        self.assertEqual(run_check(warning, cl.scan_help_wording), [])
        order = "Wait for officials to arrive."
        self.assertEqual(len(run_check(order, cl.scan_help_wording)), 1)


class AiWordingTests(unittest.TestCase):
    def test_ai_request_is_flagged(self):
        errors = run_check("Ask the AI for advice.", cl.scan_ai_wording)
        self.assertEqual(len(errors), 1)

    def test_no_ai_statement_passes(self):
        errors = run_check("No AI is used. This is not an AI chat.", cl.scan_ai_wording)
        self.assertEqual(errors, [])


class CoreNumberTests(unittest.TestCase):
    def test_core_snippets_exist(self):
        report = cl.Report()
        cl.check_core_number_sources(report)
        self.assertEqual(report.errors, [])

    def test_conflicting_numbers_are_flagged(self):
        text = (
            "Boil kidney beans for 10 minutes.\n"
            "Heavy bleeding: soaking 1 pad an hour for 2 hours.\n"
            "Severe dehydration: no urine for a day.\n"
            "Cool a burn with cool running water for 10 minutes.\n"
            "Flush eyes with clean water for 15 minutes.\n"
            "Warm frostbite in 40 C water for 10 minutes.\n"
            "Eat food left above 32 C (90 F) for 2 hours.\n"
        )
        report = cl.Report()
        cl.scan_core_numbers(make_units(text), Path("test-guide.md"), report)
        self.assertGreaterEqual(len(report.errors), 7)
        joined = " ".join(error[2] for error in report.errors)
        for rule_id in (
            "kidney_beans_minutes",
            "heavy_bleeding_rate",
            "dehydration_six_hours",
            "burn_cooling_minutes",
            "flush_twenty_minutes",
            "frostbite_water",
            "food_hot_rule",
        ):
            self.assertIn(rule_id, joined)

    def test_canonical_values_pass(self):
        text = (
            "For kidney beans, boil hard for at least 30 minutes before simmering.\n"
            "Heavy bleeding: soaking 2 pads an hour for 2 hours or more.\n"
            "Severe dehydration: no urine for 6 hours or more.\n"
            "Cool a burn with clean running water for 20 minutes.\n"
            "Flush eyes with clean, cool water for at least 20 minutes.\n"
            "Warm frostbite in 37-39 C (98.6-102.2 F) water for 15-30 minutes.\n"
            "Discard food above 4 C (40 F) for more than 2 hours, or above 32 C (90 F) for more than 1 hour.\n"
            "Cook poultry and game birds to 74 C (165 F); ground meat to 71 C (160 F); "
            "fish to 63 C (145 F); leftovers reheated to 74 C (165 F).\n"
            "Heat milk to 63 C (145 F) for 30 minutes, or to 72 C (161 F) for 15 seconds.\n"
            "Run generators outdoors at least 20 ft (6 m) from houses, windows, doors, and vents.\n"
            "Adult CPR: 30 chest compressions, then 2 rescue breaths. Switch compressors about every 2 minutes.\n"
            "Boil low-acid home-canned food for 10 minutes before eating, adding time for altitude.\n"
            "Wash with soap and running water for 15 minutes after an animal bite.\n"
        )
        report = cl.Report()
        cl.scan_core_numbers(make_units(text), Path("test-guide.md"), report)
        self.assertEqual(report.errors, [])


if __name__ == "__main__":
    unittest.main()

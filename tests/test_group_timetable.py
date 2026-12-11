import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from group_timetable import detect_day_status, is_shortened_bell_schedule


class OfficialDayStatusTests(unittest.TestCase):
    def test_explicit_cancellation_notice(self):
        result = detect_day_status("Занятия отменены в связи с погодными условиями", {})
        self.assertEqual(result["status"], "cancelled")
        self.assertEqual(result["statusSource"], "official_notice")

    def test_explicit_shortened_lessons_notice(self):
        result = detect_day_status("В колледже сокращённые пары", {})
        self.assertEqual(result["status"], "shortened")
        self.assertEqual(result["statusSource"], "official_notice")

    def test_shortened_pairs_verb_notice(self):
        result = detect_day_status("Сегодня пары сокращены", {})
        self.assertEqual(result["status"], "shortened")
        self.assertEqual(result["statusSource"], "official_notice")

    def test_shortened_day_detected_from_official_bell_times(self):
        bells = {
            "1": {"startTime": "08:30", "endTime": "09:00"},
            "2": {"startTime": "09:10", "endTime": "09:40"},
            "3": {"startTime": "09:50", "endTime": "10:20"},
            "4": {"startTime": "10:30", "endTime": "11:00"},
        }
        self.assertTrue(is_shortened_bell_schedule(bells))
        result = detect_day_status("Расписание звонков", bells)
        self.assertEqual(result["status"], "shortened")
        self.assertEqual(result["statusSource"], "official_bell_schedule")

    def test_normal_45_minute_bells_are_not_shortened(self):
        bells = {
            "1": {"startTime": "08:30", "endTime": "09:15"},
            "2": {"startTime": "09:20", "endTime": "10:05"},
            "3": {"startTime": "10:25", "endTime": "11:10"},
            "4": {"startTime": "11:15", "endTime": "12:00"},
        }
        self.assertFalse(is_shortened_bell_schedule(bells))
        self.assertIsNone(detect_day_status("Обычное расписание", bells)["status"])

    def test_no_evidence_is_not_mislabelled_as_cancelled_or_shortened(self):
        result = detect_day_status("Расписание занятий на 11 декабря", {})
        self.assertIsNone(result["status"])


if __name__ == "__main__":
    unittest.main()

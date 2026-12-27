import ScheduleAgendas from "./schedule-agendas";
import { TimeRangePicker, MeetingScheduler, SessionBooking } from "./schedule-booking";
import BookingPage from "./schedule-booking-page";
import Attendance from "./booking-attendance";
import Create from "./booking-create";
import Webinar from "./booking-webinar";
import Deadline from "./booking-deadline";
import type { BlockProps } from "@/data/types";

export default function ScheduleBlock({ block }: BlockProps) {
  if (block.id === "schedule-1" || block.id === "schedule-8")
    return <ScheduleAgendas block={block} />;
  if (block.id === "schedule-2") return <TimeRangePicker />;
  if (block.id === "schedule-3") return <MeetingScheduler />;
  if (block.id === "schedule-4") return <BookingPage />;
  if (block.id === "schedule-9") return <SessionBooking />;
  if (block.id === "schedule-5") return <Attendance block={block} />;
  if (block.id === "schedule-6") return <Create block={block} />;
  if (block.id === "schedule-7") return <Webinar block={block} />;
  if (block.id === "schedule-10") return <Deadline block={block} />;
  throw new Error("Unknown schedule block " + block.id);
}

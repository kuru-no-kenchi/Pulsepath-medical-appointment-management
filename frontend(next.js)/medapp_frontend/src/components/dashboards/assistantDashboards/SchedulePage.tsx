import { useState } from "react";
import { Appointment } from "@/types/appointment";
import AppointmentDetails from "@/components/ui/AppointmentDetails";
import {
  useAppoinmentsByAssistant,
  useDoctorsByAssistant,
  useDoctorSchedulesByAssistant,
} from "@/hooks/useAssistant";
import ScheduleCalendar from "@/components/ui/ScheduleCalendar";
import SchedulePageSkeleton from "@/components/ui/SchedulePageSkeleton";
import ErrorBoundary from "@/components/ui/Error.Boundary";

export default function AssSchedulePage() {
  const { data: appointments = [], isLoading } = useAppoinmentsByAssistant();
  const { data: doctors = [], isLoading: isLoadingDoctors } =
    useDoctorsByAssistant();
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [selectedDoctorId] = useState("");
  const selectedDoctor =
    doctors.find((doctor) => doctor.id === selectedDoctorId) ?? doctors[0];
  useDoctorSchedulesByAssistant(selectedDoctor?.id);

  if (isLoading && isLoadingDoctors) {
    return <SchedulePageSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Schedules</h1>
        <p className="text-gray-500">
          View assigned doctors&apos; working hours and booked appointments.
        </p>
      </div>

      <section aria-labelledby="appointments-calendar-heading">
        <div className="mb-4">
          <h2
            id="appointments-calendar-heading"
            className="text-xl font-semibold"
          >
            Booked Appointments
          </h2>
          <p className="text-sm text-gray-500">
            View all booked appointments this week.
          </p>
        </div>
        {isLoading ? (
          <SchedulePageSkeleton />
        ) : (
          <ErrorBoundary>
            <ScheduleCalendar
              appointments={appointments}
              onSelected={setSelected}
            />
          </ErrorBoundary>
        )}
      </section>
      {selected && (
        <AppointmentDetails
          appointment={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

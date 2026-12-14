"use client";
import { FiArrowLeft, FiMail, FiPhone, FiUser } from "react-icons/fi";
import { AssistantDoctor, DoctorScheduleDay } from "@/types/assistant";
import { FaUserDoctor } from "react-icons/fa6";
import { useDoctorSchedulesByAssistant } from "@/hooks/useAssistant";

interface Props {
  doctor: AssistantDoctor;
  onBack: () => void;
}

const weekdays: DoctorScheduleDay[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

function formatTime(time: string) {
  return time.slice(0, 5);
}

export default function DetailsDashboard({ doctor, onBack }: Props) {
  const {
    data: schedules = [],
    isLoading,
    isError,
  } = useDoctorSchedulesByAssistant(doctor.id);
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* HEADER */}

      <div className="flex justify-between items-start">
        <div>
          <button
            onClick={onBack}
            aria-label="Back"
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-900 to-blue-500 hover:bg-blue-700 text-white px-4 py-2 rounded-lg mb-5"
          >
            <FiArrowLeft aria-hidden="true" />
            Back
          </button>
          <h1 className="text-3xl font-bold">Doctor Details</h1>
        </div>
        <span className="px-4 py-2 rounded-full bg-green-100 text-green-700 font-medium">
          Active Doctor
        </span>
      </div>

      {/* PROFILE CARD */}

      <div className="bg-white rounded-2xl shadow border p-8">
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 rounded-full bg-blue-100 flex items-center justify-center">
            <FiUser size={40} className="text-blue-600" />
          </div>

          <div>
            <h2 className="text-2xl font-bold">{doctor.fullName}</h2>
          </div>
        </div>
      </div>

      {/* INFORMATION */}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* PERSONAL */}

        <div className="bg-white rounded-2xl shadow border p-6">
          <h3 className="text-xl font-semibold mb-5">Personal Information</h3>

          <div className="space-y-5">
            <InfoRow
              icon={<FiUser />}
              label="Full Name"
              value={`${doctor.fullName}`}
            />
          </div>
        </div>

        {/* CONTACT */}

        <div className="bg-white rounded-2xl shadow border p-6">
          <h3 className="text-xl font-semibold mb-5">Contact Information</h3>

          <div className="space-y-5">
            <InfoRow icon={<FiMail />} label="Email" value={doctor.email} />

            <InfoRow icon={<FiPhone />} label="Phone" value={doctor.phone} />
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow border p-6">
          <h3 className="text-xl font-semibold mb-5">Specialty</h3>

          <InfoRow
            icon={<FaUserDoctor />}
            label="Specilty"
            value={doctor.specialty}
          />
        </div>
      </div>
      <section className="rounded-2xl border bg-white p-6 shadow">
        <h3 className="mb-5 text-xl font-semibold">Weekly Schedule</h3>

        {isLoading ? (
          <p role="status" className="text-sm text-gray-500">
            Loading schedule...
          </p>
        ) : isError ? (
          <p role="alert" className="text-sm text-red-600">
            Could not load this doctor&apos;s schedule. Please try again.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-80 text-left text-sm">
              <thead>
                <tr className="border-b text-gray-500">
                  <th scope="col" className="px-3 py-2 font-medium">
                    Day
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Working hours
                  </th>
                </tr>
              </thead>
              <tbody>
                {weekdays.map((day) => {
                  const hours = schedules
                    .filter((schedule) => schedule.dayOfWeek === day)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime));

                  return (
                    <tr key={day} className="border-b last:border-0">
                      <th
                        scope="row"
                        className="px-3 py-3 font-medium text-gray-800"
                      >
                        {day.charAt(0) + day.slice(1).toLowerCase()}
                      </th>
                      <td className="px-3 py-3 text-gray-600">
                        {hours.length
                          ? hours
                              .map(
                                (schedule) =>
                                  `${formatTime(schedule.startTime)} - ${formatTime(schedule.endTime)}`,
                              )
                              .join(", ")
                          : "Not scheduled"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {schedules.length === 0 && (
              <p className="mt-3 text-sm text-gray-500">
                No working hours have been set for this doctor yet.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex justify-between items-center border-b pb-3">
      <div className="flex items-center gap-3 text-gray-500">
        <div className="text-blue-600">{icon}</div>

        <span>{label}</span>
      </div>

      <span className="font-medium text-gray-800">{value}</span>
    </div>
  );
}

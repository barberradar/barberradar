"use client";
import { useEffect, useState } from "react";
import { createClient } from "../../utils/supabase/client";
import NotificationBell from "../components/NotificationBell";
const formatBookingDate = (dateString: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString;
  }

  return new Date(`${dateString}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
};
const dayOrder: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

const timeToMinutes = (timeString: string) => {
  const match = timeString
    .trim()
    .toLowerCase()
    .match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/);

  if (!match) return Number.MAX_SAFE_INTEGER;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const period = match[3];

  if (period === "pm" && hour !== 12) hour += 12;
  if (period === "am" && hour === 12) hour = 0;

  return hour * 60 + minute;
};

export default function BarberDashboard() {
    const [barberName, setBarberName] = useState("");
const [bookings, setBookings] = useState<any[]>([]);
const [loading, setLoading] = useState(true);
const [services, setServices] = useState<any[]>([]);
const [showAddService, setShowAddService] = useState(false);
const [newServiceName, setNewServiceName] = useState("");
const [newServicePrice, setNewServicePrice] = useState("");
const [newServiceDescription, setNewServiceDescription] = useState("");
const [savingService, setSavingService] = useState(false);
const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
const [editServiceName, setEditServiceName] = useState("");
const [editServicePrice, setEditServicePrice] = useState("");
const [editServiceDescription, setEditServiceDescription] = useState("");
const [deletingServiceId, setDeletingServiceId] = useState<number | null>(null);
const [availability, setAvailability] = useState<any[]>([]);
const [newAvailabilityDay, setNewAvailabilityDay] = useState("");
const [newAvailabilityTime, setNewAvailabilityTime] = useState("");
const [savingAvailability, setSavingAvailability] = useState(false);

const [editingAvailabilityId, setEditingAvailabilityId] = useState<number | null>(null);
const [editAvailabilityDay, setEditAvailabilityDay] = useState("");
const [editAvailabilityTime, setEditAvailabilityTime] = useState("");

const [portfolio, setPortfolio] = useState<any[]>([]);
const [portfolioTitle, setPortfolioTitle] = useState("");
const [portfolioService, setPortfolioService] = useState("");
const [portfolioFile, setPortfolioFile] = useState<File | null>(null);
const [uploadingPortfolio, setUploadingPortfolio] = useState(false);

useEffect(() => {
  const loadDashboard = async () => {
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/login";
      return;
    }

    const { data: barber, error: barberError } = await supabase
      .from("barbers")
      .select("slug, name")
      .eq("owner_id", user.id)
      .single();

   if (barberError || !barber) {
  console.error("Barber profile error:", barberError);
  window.location.href = "/";
  return;
}

    setBarberName(barber.name);
    const { data: serviceData, error: serviceError } = await supabase
  .from("barber_services")
  .select("*")
  .eq("barber_slug", barber.slug)
  .order("id", { ascending: true });

if (serviceError) {
  console.error("Barber services error:", serviceError);
} else {
  setServices(serviceData || []);
}
const { data: availabilityData, error: availabilityError } = await supabase
  .from("barber_availability")
  .select("*")
  .eq("barber_slug", barber.slug)
  .order("id", { ascending: true });

if (availabilityError) {
  console.error("Barber availability error:", availabilityError);
} else {
  setAvailability(availabilityData || []);
}

const { data: portfolioData, error: portfolioError } = await supabase
  .from("barber_portfolio")
  .select("*")
  .eq("barber_slug", barber.slug)
  .order("created_at", { ascending: false });

if (portfolioError) {
  console.error("Barber portfolio error:", portfolioError);
} else {
  setPortfolio(portfolioData || []);
}

    const { data: bookingData, error: bookingError } = await supabase
      .from("bookings")
      .select("*")
      .eq("barber", barber.slug)
      .order("created_at", { ascending: false });

    if (bookingError) {
      console.error("Barber bookings error:", bookingError);
      setLoading(false);
      return;
    }

    setBookings(bookingData || []);
    setLoading(false);
  };

  loadDashboard();
}, []);

const uploadPortfolioCut = async () => {
  if (!portfolioFile) return;

  setUploadingPortfolio(true);

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    setUploadingPortfolio(false);
    return;
  }

  const { data: barber, error: barberError } = await supabase
    .from("barbers")
    .select("slug")
    .eq("owner_id", user.id)
    .single();

  if (barberError || !barber) {
    console.error("Portfolio barber error:", barberError);
    setUploadingPortfolio(false);
    return;
  }

  const fileExt = portfolioFile.name.split(".").pop();
  const fileName = `${barber.slug}/${Date.now()}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from("barber-portfolio")
    .upload(fileName, portfolioFile);

  if (uploadError) {
    console.error("Portfolio upload error:", uploadError);
    setUploadingPortfolio(false);
    return;
  }

  const { data: publicUrlData } = supabase.storage
    .from("barber-portfolio")
    .getPublicUrl(fileName);

  const { data: newPortfolioPost, error: portfolioInsertError } =
    await supabase
      .from("barber_portfolio")
      .insert({
        barber_slug: barber.slug,
        image_url: publicUrlData.publicUrl,
        title: portfolioTitle.trim() || null,
        service_name: portfolioService || null,
      })
      .select()
      .single();

  if (portfolioInsertError) {
    console.error("Portfolio insert error:", portfolioInsertError);
    setUploadingPortfolio(false);
    return;
  }

  setPortfolio((current) => [newPortfolioPost, ...current]);
  setPortfolioTitle("");
  setPortfolioService("");
  setPortfolioFile(null);
  setUploadingPortfolio(false);
};
const deletePortfolioCut = async (cut: any) => {
  const confirmed = window.confirm(
    "Are you sure you want to remove this cut from your portfolio?"
  );

  if (!confirmed) return;

  const supabase = createClient();

  const storagePath = decodeURIComponent(
    cut.image_url.split(
      "/storage/v1/object/public/barber-portfolio/"
    )[1]
  );

  if (storagePath) {
    const { error: storageError } = await supabase.storage
      .from("barber-portfolio")
      .remove([storagePath]);

    if (storageError) {
      console.error("Portfolio photo delete error:", storageError);
      return;
    }
  }

  const { error: deleteError } = await supabase
    .from("barber_portfolio")
    .delete()
    .eq("id", cut.id);

  if (deleteError) {
    console.error("Portfolio delete error:", deleteError);
    return;
  }

  setPortfolio((current) =>
    current.filter((item) => item.id !== cut.id)
  );
};

const addService = async () => {
  if (!newServiceName.trim() || !newServicePrice.trim()) return;

  setSavingService(true);

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    setSavingService(false);
    return;
  }

  const { data: barber, error: barberError } = await supabase
    .from("barbers")
    .select("slug")
    .eq("owner_id", user.id)
    .single();

  if (barberError || !barber) {
    console.error("Barber lookup error:", barberError);
    setSavingService(false);
    return;
  }

  const { data, error } = await supabase
    .from("barber_services")
    .insert({
      barber_slug: barber.slug,
      service_name: newServiceName.trim(),
      price: Number(newServicePrice),
      description: newServiceDescription.trim() || null,
    })
    .select()
    .single();

  if (error) {
    console.error("Add service error:", error);
    setSavingService(false);
    return;
  }

  setServices((current) => [...current, data]);
  setNewServiceName("");
  setNewServicePrice("");
  setNewServiceDescription("");
  setShowAddService(false);
  setSavingService(false);
};
const saveServiceEdit = async () => {
  if (
    editingServiceId === null ||
    !editServiceName.trim() ||
    !editServicePrice.trim()
  ) {
    return;
  }

  const supabase = createClient();

  const { data, error } = await supabase
    .from("barber_services")
    .update({
      service_name: editServiceName.trim(),
      price: Number(editServicePrice),
      description: editServiceDescription.trim() || null,
    })
    .eq("id", editingServiceId)
    .select()
    .single();

  if (error) {
    console.error("Edit service error:", error);
    return;
  }

  setServices((current) =>
    current.map((service) =>
      service.id === editingServiceId ? data : service
    )
  );

  setEditingServiceId(null);
};
const deleteService = async (serviceId: number) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this service?"
  );

  if (!confirmed) return;

  const supabase = createClient();

  const { error } = await supabase
    .from("barber_services")
    .delete()
    .eq("id", serviceId);

  if (error) {
    console.error("Delete service error:", error);
    return;
  }

  setServices((current) =>
    current.filter((service) => service.id !== serviceId)
  );

  setEditingServiceId(null);
};
const addAvailability = async () => {
  if (!newAvailabilityDay.trim() || !newAvailabilityTime.trim()) return;

  setSavingAvailability(true);

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    setSavingAvailability(false);
    return;
  }

  const { data: barber, error: barberError } = await supabase
    .from("barbers")
    .select("slug")
    .eq("owner_id", user.id)
    .single();

  if (barberError || !barber) {
    console.error("Availability barber error:", barberError);
    setSavingAvailability(false);
    return;
  }

const duplicateExists = availability.some(
  (slot) =>
    slot.day.trim().toLowerCase() === newAvailabilityDay.trim().toLowerCase() &&
    slot.time.trim().toLowerCase() === newAvailabilityTime.trim().toLowerCase()
);

if (duplicateExists) {
  alert("That availability already exists.");
  setSavingAvailability(false);
  return;
}

  const { data, error } = await supabase
    .from("barber_availability")
    .insert({
      barber_slug: barber.slug,
      day: newAvailabilityDay.trim(),
      time: newAvailabilityTime.trim(),
      is_available: true,
    })
    .select()
    .single();

  if (error) {
    console.error("Add availability error:", error);
    setSavingAvailability(false);
    return;
  }

  setAvailability((current) => [...current, data]);

  setNewAvailabilityDay("");
  setNewAvailabilityTime("");
  setSavingAvailability(false);
};
const deleteAvailability = async (slotId: number) => {
  const confirmed = window.confirm(
    "Are you sure you want to remove this availability?"
  );

  if (!confirmed) return;

  const supabase = createClient();

  const { error } = await supabase
    .from("barber_availability")
    .delete()
    .eq("id", slotId);

  if (error) {
    console.error("Delete availability error:", error);
    return;
  }

  setAvailability((current) =>
    current.filter((slot) => slot.id !== slotId)
  );
};

const saveAvailabilityEdit = async () => {
  if (
    editingAvailabilityId === null ||
    !editAvailabilityDay.trim() ||
    !editAvailabilityTime.trim()
  ) {
    return;
  }

const duplicateExists = availability.some(
  (slot) =>
    slot.id !== editingAvailabilityId &&
    slot.day.trim().toLowerCase() === editAvailabilityDay.trim().toLowerCase() &&
    slot.time.trim().toLowerCase() === editAvailabilityTime.trim().toLowerCase()
);

if (duplicateExists) {
  alert("That availability already exists.");
  return;
}

  const supabase = createClient();

  const { error } = await supabase
    .from("barber_availability")
    .update({
      day: editAvailabilityDay.trim(),
      time: editAvailabilityTime.trim(),
    })
    .eq("id", editingAvailabilityId);

  if (error) {
    console.error("Edit availability error:", error);
    return;
  }

  setAvailability((current) =>
    current.map((slot) =>
      slot.id === editingAvailabilityId
        ? {
            ...slot,
            day: editAvailabilityDay.trim(),
            time: editAvailabilityTime.trim(),
          }
        : slot
    )
  );

  setEditingAvailabilityId(null);
  setEditAvailabilityDay("");
  setEditAvailabilityTime("");
};

const signOut = async () => {
  const supabase = createClient();

  await supabase.auth.signOut();

  window.location.href = "/";
};
const canMarkNoShow = (booking: any) => {
  if (booking.status !== "confirmed") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(booking.date)) return false;

  const minutes = timeToMinutes(booking.time);
  if (minutes === Number.MAX_SAFE_INTEGER) return false;

  const deadline = new Date(`${booking.date}T00:00:00`);
  deadline.setMinutes(minutes + 15);
  return Date.now() >= deadline.getTime();
};
const updateBookingStatus = async (
  bookingId: number,
  newStatus: string
) => {
  const supabase = createClient();

  const booking = bookings.find(
    (booking) => booking.id === bookingId
  );
if (!booking) return;

if (newStatus === "no_show") {
  if (!canMarkNoShow(booking)) {
    alert("Wait until 15 minutes after the appointment starts.");
    return;
  }
  if (!window.confirm("Mark this appointment as a no-show?")) return;
}
  const { error } = await supabase
    .from("bookings")
  .update({
  status: newStatus,
  ...(newStatus === "cancelled"
    ? { cancelled_by: "barber" }
    : {}),
})
    .eq("id", bookingId);

  if (error) {
    console.error("Status update error:", error);
    return;
  }


  setBookings((current) =>
    current.map((booking) =>
      booking.id === bookingId
        ? { ...booking, status: newStatus }
        : booking
    )
  );
};
const reopenSlot = async (bookingId: number) => {
  const supabase = createClient();

  const { error } = await supabase
  .from("bookings")
  .update({ status: "reopened" })
  .eq("id", bookingId);

  if (error) {
    console.error("Reopen slot error:", error);
    return;
  }

  setBookings((current) =>
  current.map((booking) =>
    booking.id === bookingId
      ? { ...booking, status: "reopened" }
      : booking
  )
);
};
const activeBookings = bookings.filter(
  (booking) =>
 booking.status !== "cancelled" &&
booking.status !== "reopened" &&
booking.status !== "no_show"
);

const upcomingBookings = bookings
.filter((booking) => {
  if (
    booking.status === "cancelled" ||
booking.status === "reopened" ||
booking.status === "completed" ||
booking.status === "no_show"
  ) {
    return false;
  }

  const hasRealDate = /^\d{4}-\d{2}-\d{2}$/.test(booking.date);
  if (!hasRealDate) return true;

  const now = new Date();
  const todayLabel = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  if (booking.date < todayLabel) return false;

  if (
    booking.date === todayLabel &&
    timeToMinutes(booking.time) <= currentMinutes
  ) {
    return false;
  }

  return true;
})
  .sort((bookingA: any, bookingB: any) => {
    const dateA = /^\d{4}-\d{2}-\d{2}$/.test(bookingA.date)
      ? bookingA.date
      : "9999-12-31";
    const dateB = /^\d{4}-\d{2}-\d{2}$/.test(bookingB.date)
      ? bookingB.date
      : "9999-12-31";

    return (
      dateA.localeCompare(dateB) ||
      timeToMinutes(bookingA.time) - timeToMinutes(bookingB.time)
    );
  });
  const pastBookings = bookings.filter(
  (booking) => !upcomingBookings.includes(booking)
);

const upcomingCount = upcomingBookings.length;
const today = new Date();

const todayLabel = `${today.getFullYear()}-${String(
  today.getMonth() + 1
).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
const canReopenBooking = (booking: any) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(booking.date)) return false;

  const currentMinutes =
    today.getHours() * 60 + today.getMinutes();

  return (
    booking.date > todayLabel ||
    (booking.date === todayLabel &&
      timeToMinutes(booking.time) > currentMinutes)
  );
};
const todaysAppointments = activeBookings.filter(
  (booking) => booking.date === todayLabel
);

const todayCount = todaysAppointments.length;

const earnings = bookings
  .filter((booking) => booking.status === "completed")
  .reduce(
    (total, booking) => total + Number(booking.price || 0),
    0
  );
  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-6xl px-6 py-12">

        <p className="text-sm font-bold tracking-[0.2em] text-red-500">
          BARBERRADAR
        </p>


<div className="flex items-center justify-between">
  <a
    href="/"
    className="inline-flex rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white"
  >
    ← Home
  </a>

<NotificationBell showBookingsLink={false} role="barber" />

  <button
    onClick={signOut}
    className="rounded-xl border border-red-500/50 px-4 py-2 text-sm font-semibold text-red-500 hover:bg-red-500 hover:text-white"
  >
    Log Out
  </button>
</div>
        <div className="mt-4">
          <h1 className="text-4xl font-bold">
  Welcome back, {barberName}
</h1>

          <p className="mt-2 text-zinc-400">
            Manage your appointments and business.
          </p>
        </div>

<a
  href="/barber-profile/edit"
  className="mt-5 inline-flex rounded-xl border border-red-500/50 px-4 py-2 text-sm font-semibold text-red-500 hover:bg-red-500 hover:text-white"
>
  Edit Profile
</a>
        <div className="mt-10 grid gap-4 md:grid-cols-3">

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
            <p className="text-sm text-zinc-400">
              Today's Appointments
            </p>
           <p className="mt-2 text-3xl font-bold">{todayCount}</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
            <p className="text-sm text-zinc-400">
              Upcoming
            </p>
            <p className="mt-2 text-3xl font-bold">{upcomingCount}</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
            <p className="text-sm text-zinc-400">
              Earnings
            </p>
           <p className="mt-2 text-3xl font-bold">${earnings}</p>
          </div>

        </div>
        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
  <div className="flex items-center justify-between">
    <div>
      <h2 className="text-xl font-bold">Manage Services</h2>
      <p className="mt-1 text-sm text-zinc-400">
        Add, edit, or remove the services customers can book.
      </p>
    </div>
   <button
  onClick={() => setShowAddService(true)}
  className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white"
>
  + Add Service
</button>
  </div>
{showAddService && (
  <div className="mt-6 rounded-xl border border-zinc-800 bg-black p-4">
    <div className="grid gap-4">
      <input
        value={newServiceName}
        onChange={(e) => setNewServiceName(e.target.value)}
        placeholder="Service name"
        className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
      />

      <input
        value={newServicePrice}
        onChange={(e) => setNewServicePrice(e.target.value)}
        placeholder="Price"
        type="number"
        className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
      />

      <input
        value={newServiceDescription}
        onChange={(e) => setNewServiceDescription(e.target.value)}
        placeholder="Description"
        className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
      />

     <button
  onClick={addService}
  disabled={savingService}
  className="rounded-xl bg-red-500 px-4 py-3 font-semibold text-white disabled:opacity-50"
>
  {savingService ? "Saving..." : "Save Service"}
</button>


<button
  onClick={() => setShowAddService(false)}
  className="rounded-xl border border-zinc-700 px-4 py-3 font-semibold"
>
  Cancel
</button>
    </div>
  </div>
)}
  <div className="mt-6 space-y-3">
    {services.length === 0 ? (
      <p className="text-zinc-500">No services added yet.</p>
    ) : (
      services.map((service) => (
        <div
          key={service.id}
          className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black p-4"
        >
          <div>
            <p className="font-semibold">{service.service_name}</p>

            {service.description && (
              <p className="mt-1 text-sm text-zinc-400">
                {service.description}
              </p>
            )}
          </div>

    <div className="flex items-center gap-3">
  <p className="font-bold">${service.price}</p>

  <button
    onClick={() => {
      setEditingServiceId(service.id);
      setEditServiceName(service.service_name);
      setEditServicePrice(String(service.price));
      setEditServiceDescription(service.description || "");
    }}
    className="rounded-lg border border-red-500/50 px-3 py-2 text-sm font-semibold text-red-400"
  >
    Edit
  </button>
</div>
{editingServiceId === service.id && (
  <div className="mt-4 grid gap-3 border-t border-zinc-800 pt-4">
    <input
      value={editServiceName}
      onChange={(e) => setEditServiceName(e.target.value)}
      placeholder="Service name"
      className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
    />

    <input
      value={editServicePrice}
      onChange={(e) => setEditServicePrice(e.target.value)}
      placeholder="Price"
      type="number"
      className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
    />

    <input
      value={editServiceDescription}
      onChange={(e) => setEditServiceDescription(e.target.value)}
      placeholder="Description"
      className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
    />

<button
  onClick={saveServiceEdit}
  className="rounded-xl bg-red-500 px-4 py-3 font-semibold text-white"
>
  Save Changes
</button>

    <button
      onClick={() => setEditingServiceId(null)}
      className="rounded-xl border border-zinc-700 px-4 py-3 font-semibold"
    >
      Cancel
    </button>

    <button
  onClick={() => deleteService(service.id)}
  className="rounded-xl border border-red-500/60 px-4 py-3 font-semibold text-red-400"
>
  Delete Service
</button>
  </div>
)}
        </div>
      ))
    )}
  </div>
</section>

<section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
  <div>
    <h2 className="text-xl font-bold">Recent Cuts</h2>
    <p className="mt-1 text-sm text-zinc-400">
      Upload your latest work for customers to see.
    </p>
  </div>

<div className="mt-6 grid min-w-0 grid-cols-1 gap-4 rounded-xl border border-zinc-800 bg-black p-4">
    <input
      type="text"
      value={portfolioTitle}
      onChange={(e) => setPortfolioTitle(e.target.value)}
      placeholder="Style name (optional)"
      className="min-w-0 w-full max-w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
    />

    <select
  value={portfolioService}
  onChange={(e) => setPortfolioService(e.target.value)}
  className="min-w-0 w-full max-w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
>
  <option value="">Choose a service (optional)</option>

  {services.map((service) => (
    <option
      key={service.id}
      value={service.service_name}
    >
      {service.service_name}
    </option>
  ))}
</select>

    <input
      type="file"
      accept="image/*"
      onChange={(e) => setPortfolioFile(e.target.files?.[0] || null)}
      className="min-w-0 w-full max-w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-300"
    />

    <button
      type="button"
      onClick={uploadPortfolioCut}
      disabled={!portfolioFile || uploadingPortfolio}
      className="min-w-0 w-full max-w-full rounded-xl bg-red-500 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
    >
      {uploadingPortfolio ? "Uploading..." : "Upload Cut"}
    </button>
  </div>

  {portfolio.length === 0 ? (
    <p className="mt-6 text-sm text-zinc-500">
      No recent cuts uploaded yet.
    </p>
  ) : (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {portfolio.map((cut) => (
        <div
          key={cut.id}
          className="overflow-hidden rounded-xl border border-zinc-800 bg-black"
        >
          <img
            src={cut.image_url}
            alt={cut.title || "Recent cut"}
            className="aspect-square w-full object-cover"
          />

          <div className="p-3">
            <p className="font-semibold">
              {cut.title || "Recent Cut"}
            </p>
            <button
  type="button"
  onClick={() => deletePortfolioCut(cut)}
  className="mt-3 w-full rounded-lg border border-red-500/50 px-3 py-2 text-sm font-semibold text-red-400 hover:bg-red-500/10"
>
  Remove Cut
</button>
          </div>
        </div>
      ))}
    </div>
  )}
</section>

<section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
  <div className="flex items-center justify-between">
    <div>
      <h2 className="text-xl font-bold">Manage Availability</h2>
      <p className="mt-1 text-sm text-zinc-400">
        Add or remove the times customers can book.
      </p>
    </div>
  </div>
<div className="mt-6 grid gap-3 md:grid-cols-3">
  <select
  value={newAvailabilityDay}
  onChange={(e) => setNewAvailabilityDay(e.target.value)}
  className="rounded-xl border border-zinc-800 bg-black px-4 py-3 text-white"
>
  <option value="">Choose a day</option>
  <option value="Monday">Monday</option>
  <option value="Tuesday">Tuesday</option>
  <option value="Wednesday">Wednesday</option>
  <option value="Thursday">Thursday</option>
  <option value="Friday">Friday</option>
  <option value="Saturday">Saturday</option>
  <option value="Sunday">Sunday</option>
</select>

<select
  value={newAvailabilityTime}
  onChange={(e) => setNewAvailabilityTime(e.target.value)}
  className="rounded-xl border border-zinc-800 bg-black px-4 py-3 text-white"
>
  <option value="">Choose a time</option>
  <option value="7:00 am">7:00 am</option>
<option value="7:30 am">7:30 am</option>
  <option value="8:00 am">8:00 am</option>
  <option value="8:30 am">8:30 am</option>
  <option value="9:00 am">9:00 am</option>
  <option value="9:30 am">9:30 am</option>
  <option value="10:00 am">10:00 am</option>
  <option value="10:30 am">10:30 am</option>
  <option value="11:00 am">11:00 am</option>
  <option value="11:30 am">11:30 am</option>
  <option value="12:00 pm">12:00 pm</option>
  <option value="12:30 pm">12:30 pm</option>
  <option value="1:00 pm">1:00 pm</option>
  <option value="1:30 pm">1:30 pm</option>
  <option value="2:00 pm">2:00 pm</option>
  <option value="2:30 pm">2:30 pm</option>
  <option value="3:00 pm">3:00 pm</option>
  <option value="3:30 pm">3:30 pm</option>
  <option value="4:00 pm">4:00 pm</option>
  <option value="4:30 pm">4:30 pm</option>
  <option value="5:00 pm">5:00 pm</option>
  <option value="5:30 pm">5:30 pm</option>
  <option value="6:00 pm">6:00 pm</option>
  <option value="6:30 pm">6:30 pm</option>
  <option value="7:00 pm">7:00 pm</option>
  <option value="7:30 pm">7:30 pm</option>
  <option value="8:00 pm">8:00 pm</option>
  <option value="8:30 pm">8:30 pm</option>
  <option value="9:00 pm">9:00 pm</option>
  <option value="9:30 pm">9:30 pm</option>
  <option value="10:00 pm">10:00 pm</option>
  <option value="10:30 pm">10:30 pm</option>
  <option value="11:00 pm">11:00 pm</option>
</select>

  <button
    onClick={addAvailability}
    disabled={savingAvailability}
    className="rounded-xl bg-red-500 px-4 py-3 font-semibold text-white disabled:opacity-50"
  >
    {savingAvailability ? "Adding..." : "+ Add Availability"}
  </button>
</div>
  <div className="mt-6 space-y-3">
    {availability.length === 0 ? (
      <p className="text-zinc-500">No availability added yet.</p>
    ) : (
  [...availability]
  .sort(
    (slotA: any, slotB: any) =>
      ((dayOrder[slotA.day] ?? 7) - (dayOrder[slotB.day] ?? 7)) ||
      (timeToMinutes(slotA.time) - timeToMinutes(slotB.time))
  )
  .map((slot) => (
  <div
    key={slot.id}
    className="rounded-xl border border-zinc-800 bg-black p-4"
  >
    {editingAvailabilityId === slot.id ? (
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={editAvailabilityDay}
          onChange={(e) => setEditAvailabilityDay(e.target.value)}
          placeholder="Day, e.g. Monday"
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
        />

        <input
          value={editAvailabilityTime}
          onChange={(e) => setEditAvailabilityTime(e.target.value)}
          placeholder="Time, e.g. 2:00 PM"
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white"
        />

        <button
          type="button"
          onClick={saveAvailabilityEdit}
          className="rounded-lg bg-red-500 px-4 py-3 text-sm font-semibold text-white"
        >
          Save
        </button>

        <button
          type="button"
          onClick={() => {
            setEditingAvailabilityId(null);
            setEditAvailabilityDay("");
            setEditAvailabilityTime("");
          }}
          className="rounded-lg border border-zinc-700 px-4 py-3 text-sm font-semibold text-white"
        >
          Cancel
        </button>
      </div>
    ) : (
<div className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">{slot.day}</p>
          <p className="text-sm text-zinc-400">{slot.time}</p>
        </div>

     <div className="flex min-w-0 flex-wrap items-center gap-3">
          <span className="text-sm text-green-400">
            {slot.is_available ? "Available" : "Unavailable"}
          </span>

          <button
            type="button"
            onClick={() => {
              setEditingAvailabilityId(slot.id);
              setEditAvailabilityDay(slot.day);
              setEditAvailabilityTime(slot.time);
            }}
            className="rounded-lg border border-zinc-700 px-3 py-2 text-sm font-semibold text-white"
          >
            Edit
          </button>

          <button
            type="button"
            onClick={() => deleteAvailability(slot.id)}
            className="rounded-lg border border-red-500/60 px-3 py-2 text-sm font-semibold text-red-400"
          >
            Remove
          </button>
        </div>
      </div>
    )}
  </div>
))
    )}
  </div>
</section>

        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
          <h2 className="text-xl font-bold">
            Upcoming Appointments
          </h2>

   {upcomingBookings.length === 0 ? (
  <p className="mt-4 text-zinc-500">
    No upcoming appointments yet.
  </p>
) : (
  <div className="mt-4 space-y-4">
 {upcomingBookings.map((booking) => (
      <div
        key={booking.id}
        className="rounded-xl border border-zinc-800 bg-black p-4"
      >
        <p className="font-bold text-white">
          {booking.service}
        </p>
        {booking.look_title && (
  <p className="mt-1 text-sm text-red-400">
    Requested look: {booking.look_title}
  </p>
)}
        {booking.customer_name && (
  <div className="mt-2">
    <p className="font-semibold text-white">
      Customer: {booking.customer_name}
    </p>

    {booking.customer_email && (
      <p className="text-zinc-400">
        {booking.customer_email}
      </p>
    )}
  </div>
)}

        <p className="mt-2 text-zinc-400">
     Date: {formatBookingDate(booking.date)}
        </p>

        <p className="text-zinc-400">
          Time: {booking.time}
        </p>
    {booking.status === "cancelled" ? (
  <div className="mt-4 flex flex-wrap gap-3">
    <span className="rounded-xl border border-red-600 px-4 py-2 font-semibold text-red-400">
      ✕ Cancelled
    </span>

    <button
      onClick={() => reopenSlot(booking.id)}
      className="rounded-xl border border-yellow-500 px-4 py-2 font-semibold text-yellow-400"
    >
      Reopen Slot
    </button>
  </div>

) : (
  <div className="mt-4 flex flex-wrap gap-3">
    {booking.status === "confirmed" ? (
<div className="flex flex-wrap gap-2">      <span className="rounded-xl border border-green-600 px-4 py-2 font-semibold text-green-400">
        ✓ Confirmed
      </span><button onClick={() => updateBookingStatus(booking.id, "completed")} className="rounded-xl border border-blue-600 px-4 py-2 font-semibold text-blue-400">Mark Completed</button></div>
    ) : (
      <button
        onClick={() => updateBookingStatus(booking.id, "confirmed")}
        className="rounded-xl border border-green-600 px-4 py-2 font-semibold text-green-400 transition hover:bg-green-600/10"
      >
        Confirm
      </button>
    )}

    <button
      onClick={() => updateBookingStatus(booking.id, "cancelled")}
      className="rounded-xl border border-red-600 px-4 py-2 font-semibold text-red-400 transition hover:bg-red-600/10"
    >
      Cancel Appointment
    </button>
  </div>
)}
  </div>
))}
</div>
)}     
        </section>
<section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
  <h2 className="text-xl font-bold">Appointment History</h2>
  <p className="mt-1 text-zinc-400">
    Your completed and canceled appointments.
  </p>

  {pastBookings.length === 0 ? (
    <p className="mt-4 text-zinc-500">
      No past appointments yet.
    </p>
  ) : (
    <div className="mt-4 space-y-4">
      {pastBookings.map((booking) => (
        <div
          key={booking.id}
          className="rounded-2xl border border-zinc-800 bg-black p-4"
        >
          <p className="text-sm font-semibold uppercase tracking-widest text-zinc-500">
            {booking.status === "cancelled" ||
            booking.status === "reopened"
              ? "Canceled"
: booking.status === "no_show"
  ? "No-show"
  : booking.status === "completed"
    ? "Completed"
    : "Awaiting outcome"}
          </p>

          <p className="mt-2 font-bold text-white">
            {booking.service}
          </p>
{booking.look_title && (
  <p className="mt-1 text-sm text-red-400">
    Requested look: {booking.look_title}
  </p>
)}
          {booking.customer_name && (
            <p className="mt-2 text-zinc-300">
              Customer: {booking.customer_name}
            </p>
          )}

          {booking.customer_email && (
            <p className="text-zinc-400">
              {booking.customer_email}
            </p>
          )}

          <p className="mt-2 text-zinc-400">
            Date: {formatBookingDate(booking.date)}
          </p>

          <p className="text-zinc-400">
            Time: {booking.time}
          </p>
     {booking.status === "confirmed" && (
  <button
    onClick={() => updateBookingStatus(booking.id, "completed")}
    className="mt-4 mr-3 rounded-xl border border-blue-600 px-4 py-2 font-semibold text-blue-400"
  >
    Mark Completed
  </button>
)}     
{canMarkNoShow(booking) && (
  <button
    onClick={() => updateBookingStatus(booking.id, "no_show")}
    className="mt-4 rounded-xl border border-red-600 px-4 py-2 font-semibold text-red-400"
  >
    Mark No-show
  </button>
)}
{booking.status === "cancelled" && booking.slot_closed === true &&
  canReopenBooking(booking) && (
            <button
              onClick={() => reopenSlot(booking.id)}
              className="mt-4 rounded-xl border border-yellow-500 px-4 py-2 font-semibold text-yellow-400"
            >
              Reopen Slot
            </button>
          )}
        </div>
      ))}
    </div>
  )}
</section>
      </div>
    </main>
  );
}
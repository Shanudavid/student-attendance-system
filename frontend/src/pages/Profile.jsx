import { useEffect, useState } from "react";
import api from "../api/axios";
import { getSafeApiError } from "../api/errorMessages";

// This page displays the signed-in teacher's account and assigned departments.
export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("profile/")
      .then((response) => setProfile(response.data))
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load your profile. Please try again later.")));
  }, []);

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!profile) return <p>Loading profile...</p>;

  return (
    <>
      <div className="mb-4">
        <p className="text-primary fw-semibold mb-1">ACCOUNT</p>
        <h1 className="h3">Profile</h1>
      </div>
      <div className="card border-0 shadow-sm" style={{ maxWidth: "640px" }}>
        <div className="card-body">
          <h2 className="h5">{profile.name}</h2>
          <p className="mb-2"><strong>Username:</strong> {profile.username}</p>
          <p className="mb-2"><strong>Email:</strong> {profile.email || "Not provided"}</p>
          <p className="mb-2"><strong>Role:</strong> {profile.role}</p>
          <p className="mb-2"><strong>Assigned departments:</strong></p>
          {profile.departments.length ? (
            <ul>{profile.departments.map((department) => <li key={department}>{department}</li>)}</ul>
          ) : (
            <p className="text-secondary">No departments are assigned yet.</p>
          )}
        </div>
      </div>
    </>
  );
}

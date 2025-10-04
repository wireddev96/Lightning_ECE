import { http } from "./api";
import type { EceRequest, RequestStatus } from "../types/Request";
import { REQUEST_STATUSES } from "../types/Request";

export async function getRequestsForCentre(centreId: string) {
  return http<EceRequest[]>(
    `/requests?centreId=${encodeURIComponent(centreId)}&_sort=createdAt&_order=desc`
  );
}

export async function getRequestsForEce(eceId: string) {
  return http<EceRequest[]>(
    `/requests?eceId=${encodeURIComponent(eceId)}&_sort=createdAt&_order=desc`
  );
}

export async function createRequest(params: {
  centreId: string;
  eceId: string;
  centreName?: string;
  eceName?: string;
  message?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
}) {
  // ✅ Validation
  if (!params.centreId) throw new Error("centreId is required");
  if (!params.eceId) throw new Error("eceId is required");

  // (Optional) validate date format
  if (params.date && isNaN(Date.parse(params.date))) {
    throw new Error("Invalid date format, must be ISO yyyy-mm-dd");
  }

  // (Optional) validate time strings (HH:mm)
  const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (params.startTime && !timeRegex.test(params.startTime)) {
    throw new Error("Invalid startTime, must be HH:mm");
  }
  if (params.endTime && !timeRegex.test(params.endTime)) {
    throw new Error("Invalid endTime, must be HH:mm");
  }

  const payload: EceRequest = {
    id: crypto.randomUUID?.() ?? `req_${Date.now()}_${Math.random()}`,
    centreId: params.centreId,
    eceId: params.eceId,
    centreName: params.centreName,
    eceName: params.eceName,
    status: "Pending",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    message: params.message,
    date: params.date,
    startTime: params.startTime,
    endTime: params.endTime,
  };

  return http<EceRequest>("/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function respondToRequest(
  id: string,
  status: Exclude<RequestStatus, "Pending">
) {
  if (!REQUEST_STATUSES.includes(status)) {
    throw new Error(`Invalid status: ${status}`);
  }

  return http<EceRequest>(`/requests/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, updatedAt: new Date().toISOString() }),
  });
}

export async function cancelRequest(id: string) {
  return respondToRequest(id, "Cancelled");
}











// import { http } from "./api";
// import type { EceRequest, RequestStatus } from "../types/Request";

// export async function getRequestsForCentre(centreId: string) {
//   return http<EceRequest[]>(
//     `/requests?centreId=${encodeURIComponent(centreId)}&_sort=createdAt&_order=desc`
//   );
// }

// export async function getRequestsForEce(eceId: string) {
//   return http<EceRequest[]>(
//     `/requests?eceId=${encodeURIComponent(eceId)}&_sort=createdAt&_order=desc`
//   );
// }

// export async function createRequest(params: {
//   centreId: string;
//   eceId: string;
//   centreName?: string;
//   eceName?: string;
//   message?: string;
//   date?: string;
//   startTime?: string;
//   endTime?: string;
// }) {
//   const payload: EceRequest = {
//     id: crypto.randomUUID?.() ?? `req_${Date.now()}_${Math.random()}`,
//     centreId: params.centreId,
//     eceId: params.eceId,
//     centreName: params.centreName,
//     eceName: params.eceName,
//     status: "Pending",
//     createdAt: new Date().toISOString(),
//     updatedAt: new Date().toISOString(),
//     message: params.message,
//     date: params.date,
//     startTime: params.startTime,
//     endTime: params.endTime,
//   };
//   return http<EceRequest>("/requests", {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify(payload),
//   });
// }

// export async function respondToRequest(
//   id: string,
//   status: Exclude<RequestStatus, "Pending">
// ) {
//   return http<EceRequest>(`/requests/${id}`, {
//     method: "PATCH",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ status, updatedAt: new Date().toISOString() }),
//   });
// }

// export async function cancelRequest(id: string) {
//   return respondToRequest(id, "Cancelled");
// }





// // import { http } from "./api";
// // import type { EceRequest, RequestStatus } from "../types/Request";

// // export async function getRequestsForCentre(centreId: string) {
// //   // newest first
// //   return http<EceRequest[]>(
// //     `/requests?centreId=${encodeURIComponent(centreId)}&_sort=createdAt&_order=desc`
// //   );
// // }

// // export async function getRequestsForEce(eceId: string) {
// //   return http<EceRequest[]>(
// //     `/requests?eceId=${encodeURIComponent(eceId)}&_sort=createdAt&_order=desc`
// //   );
// // }

// // export async function createRequest(params: {
// //   centreId: string;
// //   eceId: string;
// //   message?: string;
// //   date?: string;
// // }) {
// //   const payload: EceRequest = {
// //     id: crypto.randomUUID?.() ?? `req_${Date.now()}_${Math.random()}`,
// //     centreId: params.centreId,
// //     eceId: params.eceId,
// //     status: "Pending",
// //     createdAt: new Date().toISOString(),
// //     updatedAt: new Date().toISOString(),
// //     message: params.message,
// //     date: params.date,
// //     // optional denorm fields if you want (safe to omit on the backend)
// //   };
// //   return http<EceRequest>("/requests", {
// //     method: "POST",
// //     headers: { "Content-Type": "application/json" },
// //     body: JSON.stringify(payload),
// //   });
// // }

// // export async function respondToRequest(
// //   id: string,
// //   status: Exclude<RequestStatus, "Pending">
// // ) {
// //   return http<EceRequest>(`/requests/${id}`, {
// //     method: "PATCH",
// //     headers: { "Content-Type": "application/json" },
// //     body: JSON.stringify({ status, updatedAt: new Date().toISOString() }),
// //   });
// // }

// // export async function cancelRequest(id: string) {
// //   return respondToRequest(id, "Cancelled");
// // }

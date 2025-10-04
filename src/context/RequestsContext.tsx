import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import type { EceRequest, RequestStatus } from "../types/Request";
import { useAuth } from "./AuthContext";
import {
  getRequestsForCentre,
  getRequestsForEce,
  createRequest,
  respondToRequest,
} from "../services/requests";

type RequestsContextType = {
  requests: EceRequest[];
  refresh: () => Promise<void>;
  getForEce: (eceId: string) => EceRequest[];
  getForCentre: (centreId: string) => EceRequest[];
  create: (params: {
    eceId: string;
    eceName?: string;
    centreName?: string;
    message?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
  }) => Promise<void>;
  respond: (
    requestId: string,
    action: Exclude<RequestStatus, "Pending">
  ) => Promise<void>;
  cancel: (requestId: string) => Promise<void>;
  getByStatus: (status: RequestStatus) => EceRequest[];
};

const RequestsContext = createContext<RequestsContextType | undefined>(
  undefined
);

export function RequestsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [requests, setRequests] = useState<EceRequest[]>([]);

  const refresh = useCallback(async () => {
    if (!user) {
      setRequests([]);
      return;
    }

    try {
      let data: EceRequest[] = [];
      if (user.role === "Childcare Centre") {
        data = await getRequestsForCentre(user.id);
      } else if (user.role === "ECE") {
        data = await getRequestsForEce(user.id);
      }

      data = data.map((r) => ({
        ...r,
        centreName: r.centreName ?? user.fullName,
        eceName: r.eceName ?? "ECE",
      }));

      setRequests(data);
    } catch (err) {
      console.error("Failed to refresh requests:", err);
      setRequests([]);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const getForEce = (eceId: string) => requests.filter((r) => r.eceId === eceId);
  const getForCentre = (centreId: string) =>
    requests.filter((r) => r.centreId === centreId);
  const getByStatus = (status: RequestStatus) =>
    requests.filter((r) => r.status === status);

  const create = async (params: {
    eceId: string;
    eceName?: string;
    centreName?: string;
    message?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
  }) => {
    if (!user || user.role !== "Childcare Centre")
      throw new Error("Only Childcare Centre users can create requests.");

    // temp optimistic request
    const tempRequest: EceRequest = {
      id: crypto.randomUUID?.() ?? `req_${Date.now()}_${Math.random()}`,
      centreId: user.id, // always taken from logged-in user
      centreName: params.centreName ?? user.fullName,
      eceId: params.eceId,
      eceName: params.eceName,
      status: "Pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      message: params.message,
      date: params.date,
      startTime: params.startTime,
      endTime: params.endTime,
    };

    setRequests((prev) => [tempRequest, ...prev]);

    try {
      await createRequest({
        centreId: user.id, // always from auth
        eceId: params.eceId,
        eceName: params.eceName,
        centreName: params.centreName ?? user.fullName,
        message: params.message,
        date: params.date,
        startTime: params.startTime,
        endTime: params.endTime,
      });
      await refresh();
    } catch (err) {
      console.error("Failed to create request:", err);
      setRequests((prev) => prev.filter((r) => r.id !== tempRequest.id));
    }
  };

  const respond = async (
    requestId: string,
    action: Exclude<RequestStatus, "Pending">
  ) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? { ...r, status: action, updatedAt: new Date().toISOString() }
          : r
      )
    );

    try {
      await respondToRequest(requestId, action);
    } catch (err) {
      console.error("Failed to respond to request:", err);
      await refresh();
    }
  };

  const cancel = async (requestId: string) => {
    await respond(requestId, "Cancelled");
  };

  return (
    <RequestsContext.Provider
      value={{
        requests,
        refresh,
        getForEce,
        getForCentre,
        getByStatus,
        create,
        respond,
        cancel,
      }}
    >
      {children}
    </RequestsContext.Provider>
  );
}

export const useRequests = () => {
  const context = useContext(RequestsContext);
  if (!context)
    throw new Error("useRequests must be used within a RequestsProvider");
  return context;
};

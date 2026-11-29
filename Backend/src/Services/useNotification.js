import { getMessaging } from "firebase-admin/messaging";

const normalizeData = (data = {}) => {
  return Object.fromEntries(
    Object.entries(data)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => [key, String(value)]),
  );
};

const buildPayload = ({ title, body, data = {} }) => {
  const stringData = normalizeData({
    ...data,
    ...(title !== undefined ? { title } : {}),
    ...(body !== undefined ? { body } : {}),
  });

  return {
    ...(Object.keys(stringData).length > 0 ? { data: stringData } : {}),
    android: {
      priority: "high",
    },
  };
};

export const sendMessage = async ({ f_id, title, body, data = {} }) => {
  const cleanToken = typeof f_id === "string" ? f_id.trim() : "";

  if (!cleanToken) {
    console.log("Notification skipped: No valid FCM token/f_id found.");
    return null;
  }

  const messaging = getMessaging();

  const message = {
    token: cleanToken,
    ...buildPayload({ title, body, data }),
  };

  try {
    const response = await messaging.send(message);
    console.log("Message Successfully send", response);
    return response;
  } catch (error) {
    console.log("error", error.message);
    return null;
  }
};

export const sendBroadcast = async ({ fids = [], title, body, data = {} }) => {
  const validFids = [
    ...new Set(
      fids
        .map((fid) => (typeof fid === "string" ? fid.trim() : ""))
        .filter(Boolean),
    ),
  ];

  if (validFids.length === 0) {
    return { successCount: 0, failureCount: 0, failedFids: [] };
  }

  const messaging = getMessaging();
  const message = {
    tokens: validFids,
    ...buildPayload({ title, body, data }),
  };

  const response = await messaging.sendEachForMulticast(message);
  console.log(response.successCount + " messages were sent successfully");

  const failedFids = [];
  if (response.failureCount > 0) {
    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        failedFids.push(validFids[idx]);
      }
    });
    console.log("List of FIDs that caused failures: " + failedFids);
  }

  return {
    successCount: response.successCount,
    failureCount: response.failureCount,
    failedFids,
  };
};
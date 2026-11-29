import { getMessaging } from "firebase-admin/messaging";
const normalizeData = (data) => {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, String(value)]),
  );
};

const buildPayload = ({ title, body, data }) => {
  const stringData = normalizeData(data);
  return {
    ...(title || body ? { notification: { title, body } } : {}),
    ...(Object.keys(stringData) > 0 ? { data: stringData } : {}),
  };
};

/**
 * @param {object} params
 * @param {string} params.fid - Target client Firebase Installation ID
 * @param {string} [params.title] - Optional notification title
 * @param {string} [params.body] - Optional notification body
 * @param {Record<string, unknown>} [params.data] - Custom key-value payload (values coerced to strings)
 */

// export const sendMessage = async ({ f_id, title, body, data = {} }) => {
//   if (!f_id || typeof f_id !== "string") {
//     throw new Error("A valid FID (f_id) string is Required");
//   }
//   const messaging = getMessaging();

//   const message = {
//     f_id,
//     ...buildPayload({ title, body, data }),
//   };

//   try {
//     const response = await messaging.send(message);
//     console.log("Message Successfully send", response);
//   } catch (error) {
//     console.log("error", error.message);
//   }
// };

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
  const validFids = [...new Set(fids.filter(Boolean))];
  if (validFids.length === 0) {
    return { successCount: 0, failureCount: 0, failedFids: [] };
  }

  const messaging = getMessaging();
  const message = {
    fids: validFids,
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

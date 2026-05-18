const API_URL = "http://localhost:5000";

export const computeGroupAHash = async (algorithmId: string, messageHex: string): Promise<string> => {
  const response = await fetch(`${API_URL}/hash/compute`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      algorithm_id: algorithmId,
      message: messageHex,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to compute hash");
  }

  const data = await response.json();
  return data.hash;
};

let timer;
onmessage = ({ data }) => {
  clearInterval(timer);
  if (data === "start") timer = setInterval(() => postMessage(Date.now()), 250);
};

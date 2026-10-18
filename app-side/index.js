import { BaseSideService } from "@zeppos/zml/base-side";


async function fetchData(res) {
  try {
    const response = await fetch({
      url: "https://api.sky-routes.com/kalendar.json",
      method: "GET"
    });

    const resBody =
      typeof response.body === "string"
        ? JSON.parse(response.body)
        : response.body;

    const heute = new Date().toISOString().split("T")[0];

    
const tag = resBody.dani.find(
  tag => tag.gregorijanski_datum === heute
);

if (tag) {
  const praznici = tag.praznici.map(praznik => ({
    id: praznik.id,
    kategorija: praznik.kategorija,
    rang: praznik.rang,
    naziv: praznik.naziv.sr
  }));

  res(null, {
    result: praznici
  });

} else {
  res(null, {
    result: "Kein Eintrag für heute gefunden"
  });
}


  } catch (error) {
    console.log("Fehler beim Abrufen:", error);

    res(null, {
      result: "ERROR"
    });
  }
}


AppSideService(
  BaseSideService({
    onInit() {
      console.log("AppSideService onInit");
    },

    onRequest(req, res) {
      console.log("=====>,", req.method);
      if (req.method === "GET_DATA") {
        fetchData(res);
      }
    },

    onRun() {
      console.log("AppSideService onRun");
    },

    onDestroy() {
      console.log("AppSideService onDestroy");
    },
  })
);
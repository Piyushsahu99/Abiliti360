export const cardSteps = (hi: boolean) =>
  hi
    ? [
        [
          "यूडीआईडी और दिव्यांगता प्रमाण पत्र",
          "आधिकारिक पोर्टल पर पंजीकरण करें। माँगे गए दस्तावेज़ जमा करके आवेदन संख्या रखें। स्थिति देखें और निर्देश के अनुसार चुने हुए अस्पताल में मूल्यांकन कराएँ।",
          "यूडीआईडी आवेदन",
        ],
        [
          "रेलवे दिव्यांगजन रियायत कार्ड",
          "रेलवे पोर्टल पर पंजीकरण करें और Apply for Concession Card चुनें। पात्रता व वैधता जाँचें। माँगे अनुसार यूडीआईडी या रियायत प्रमाण पत्र की जानकारी दें। आवेदन संख्या रखें और मंज़ूरी के बाद कार्ड डाउनलोड करें।",
          "रेलवे आवेदन",
        ],
      ]
    : [
        [
          "UDID and disability certificate",
          "Register on the official portal. Submit the requested documents, save the reference and track your application. Follow instructions for assessment at the selected hospital.",
          "Apply for UDID",
        ],
        [
          "Railway Divyangjan concession card",
          "Register on the railway portal and select Apply for Concession Card. Check eligibility and validity. Provide the requested UDID or concession certificate details. Keep your reference and download the card after approval.",
          "Apply on Indian Railways",
        ],
      ];
export function CardGuide({ hi }: { hi: boolean }) {
  return (
    <section className="helpBox">
      <h2>{hi ? "कार्ड आवेदन सहायता" : "Card application help"}</h2>
      <p>
        {hi
          ? "दोनों आवेदन अलग हैं। जानकारी केवल संबंधित आधिकारिक पोर्टल पर दें। रियायत की पुष्टि रेलवे करेगा।"
          : "These are separate applications. Enter details only on official portals. Railways determines concession eligibility."}
      </p>
      {cardSteps(hi).map(([title, body, link], i) => (
        <article key={title}>
          <h3>{title}</h3>
          <p>{body}</p>
          <div className="actions">
            <a
              href={
                i
                  ? "https://divyangjanid.indianrail.gov.in/"
                  : "https://swavlambancard.gov.in/Applyforudid"
              }
            >
              {link} ↗
            </a>
            {!i && (
              <a href="https://swavlambancard.gov.in/track-your-application">
                {hi ? "आवेदन की स्थिति" : "Track UDID application"} ↗
              </a>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}

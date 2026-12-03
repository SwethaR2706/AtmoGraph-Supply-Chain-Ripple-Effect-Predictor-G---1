import NetworkGraph from "./NetworkGraph";
import CanvasNetworkGraph from "./CanvasNetworkGraph";

function AdaptiveNetworkGraph({
  network,
  onSelectCompany
}) {

  if (!network) return null;

  const useCanvas =
    network.nodes.length > 500 ||
    network.synthetic === true;

  if (useCanvas) {

    return (

      <CanvasNetworkGraph
        network={network}
        onSelectCompany={onSelectCompany}
      />

    );

  }

  return (

    <NetworkGraph
      network={network}
      onSelectCompany={onSelectCompany}
    />

  );

}

export default AdaptiveNetworkGraph;
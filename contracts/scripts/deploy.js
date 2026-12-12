const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();
  const chainId = network.chainId.toString();

  const minBet = hre.ethers.parseEther("0.001");
  const maxBet = hre.ethers.parseEther("0.1");

  const defaultTreasury = chainId === "31337" ? "10" : "0.5";
  const defaultJackpot = chainId === "31337" ? "0.5" : "0.05";
  const treasuryEth = process.env.INITIAL_TREASURY_ETH || defaultTreasury;
  const jackpotEth = process.env.INITIAL_JACKPOT_ETH || defaultJackpot;

  console.log(`\n🏛️  Deploying LostSlot to network "${hre.network.name}" (chainId: ${chainId})`);
  console.log(`👤 Deployer: ${deployer.address}`);

  const LostSlot = await hre.ethers.getContractFactory("LostSlot");
  const slot = await LostSlot.deploy(minBet, maxBet, {
    value: hre.ethers.parseEther(treasuryEth),
  });
  await slot.waitForDeployment();

  const contractAddress = await slot.getAddress();
  console.log(`✅ LostSlot deployed at: ${contractAddress}`);
  console.log(`💰 Initial house treasury funded: ${treasuryEth} ETH`);

  if (Number(jackpotEth) > 0) {
    const seedTx = await slot.seedJackpot({
      value: hre.ethers.parseEther(jackpotEth),
    });
    await seedTx.wait();
    console.log(`🏆 Progressive jackpot seeded: ${jackpotEth} ETH`);
  }

  // Export ABI and deployed address to frontend/src/contracts/LostSlot.json
  const artifact = await hre.artifacts.readArtifact("LostSlot");
  const frontendContractPath = path.resolve(
    __dirname,
    "../../frontend/src/contracts/LostSlot.json"
  );
  fs.mkdirSync(path.dirname(frontendContractPath), { recursive: true });

  let existing = { addresses: {} };
  if (fs.existsSync(frontendContractPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(frontendContractPath, "utf8"));
    } catch {
      existing = { addresses: {} };
    }
  }

  const output = {
    contractName: artifact.contractName,
    defaultAddress: contractAddress,
    addresses: {
      ...(existing.addresses || {}),
      [chainId]: contractAddress,
    },
    abi: artifact.abi,
    updatedAt: new Date().toISOString(),
  };

  fs.writeFileSync(frontendContractPath, JSON.stringify(output, null, 2));
  console.log(`📦 Exported ABI & address to ${frontendContractPath}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

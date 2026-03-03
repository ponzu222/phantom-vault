import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);

  console.log("Deployer:", deployer.address);
  console.log("Balance: ", ethers.formatEther(balance), "ETH\n");

  // AgentRegistry
  console.log("Deploying AgentRegistry...");
  const Registry = await ethers.getContractFactory("AgentRegistry");
  const registry = await Registry.deploy(deployer.address);
  await registry.waitForDeployment();
  const registryAddr = await registry.getAddress();
  console.log("AgentRegistry:", registryAddr);

  // VaultCore (agent = deployer initially)
  console.log("Deploying VaultCore...");
  const Vault = await ethers.getContractFactory("VaultCore");
  const vault = await Vault.deploy(deployer.address, deployer.address);
  await vault.waitForDeployment();
  const vaultAddr = await vault.getAddress();
  console.log("VaultCore:    ", vaultAddr);

  console.log("\n=== Copy these to backend/.env ===");
  console.log("AGENT_REGISTRY=" + registryAddr);
  console.log("VAULT_CONTRACT=" + vaultAddr);
}

main().catch((e) => { console.error(e); process.exit(1); });
